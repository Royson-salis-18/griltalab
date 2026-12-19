import asyncio
import logging
import os
import platform
import subprocess
import uuid
from contextlib import asynccontextmanager, suppress
from datetime import datetime, timezone
from pathlib import Path
from typing import List

from dotenv import load_dotenv
from fastapi import APIRouter, FastAPI
from pydantic import BaseModel, Field
from starlette.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

from lib.db import client, db, ensure_indexes
from routers.catalog import router as catalog_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.index_task = asyncio.create_task(ensure_indexes())
    yield
    app.state.index_task.cancel()
    with suppress(asyncio.CancelledError):
        await app.state.index_task
    client.close()


app = FastAPI(title="Grill Talab API", lifespan=lifespan)
api_router = APIRouter(prefix="/api")


class StatusCheck(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class StatusCheckCreate(BaseModel):
    client_name: str


@api_router.get("/")
async def root():
    return {"message": "Grill Talab API online"}


@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_obj = StatusCheck(**input.model_dump())
    await db.status_checks.insert_one(status_obj.model_dump())
    return status_obj


@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    status_checks = await db.status_checks.find().to_list(1000)
    return [StatusCheck(**status_check) for status_check in status_checks]


def _read_system_telemetry() -> dict:
    """Return host CPU and memory usage percentages using stdlib/OS utilities."""
    cpu_pct = 18.0
    mem_pct = 42.0
    try:
        load1, _, _ = os.getloadavg()
        cores = os.cpu_count() or 1
        cpu_pct = max(2.0, min(98.0, round((load1 / cores) * 100.0, 1)))
    except OSError:
        pass

    try:
        system = platform.system()
        if system == "Darwin":
            total_bytes = int(subprocess.check_output(["sysctl", "-n", "hw.memsize"], text=True).strip())
            vm_out = subprocess.check_output(["vm_stat"], text=True)
            page_size = 4096
            pages = {}
            for line in vm_out.splitlines():
                if "page size of" in line:
                    page_size = int(line.split("page size of")[1].split("bytes")[0].strip())
                elif ":" in line:
                    key, val = line.split(":", 1)
                    val_num = val.strip().rstrip(".")
                    if val_num.isdigit():
                        pages[key.strip()] = int(val_num)
            used_pages = pages.get("Pages active", 0) + pages.get("Pages wired down", 0) + pages.get("Pages occupied by compressor", 0)
            if total_bytes > 0 and used_pages > 0:
                mem_pct = max(5.0, min(98.0, round((used_pages * page_size / total_bytes) * 100.0, 1)))
        elif system == "Linux" and Path("/proc/meminfo").exists():
            info = {}
            for line in Path("/proc/meminfo").read_text().splitlines():
                parts = line.split(":")
                if len(parts) == 2:
                    num = parts[1].strip().split()[0]
                    if num.isdigit():
                        info[parts[0].strip()] = int(num)
            total_kb = info.get("MemTotal", 0)
            avail_kb = info.get("MemAvailable", info.get("MemFree", 0))
            if total_kb > 0:
                mem_pct = max(5.0, min(98.0, round(((total_kb - avail_kb) / total_kb) * 100.0, 1)))
    except Exception:
        pass

    return {
        "cpu": cpu_pct,
        "memory": mem_pct,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@api_router.get("/telemetry")
async def get_telemetry():
    return _read_system_telemetry()


api_router.include_router(catalog_router)
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)
