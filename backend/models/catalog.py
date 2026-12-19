import re
from typing import List
from pydantic import BaseModel, Field, field_validator

EMAIL_RE = re.compile(r"^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
TIME_RE = re.compile(r"^\d{1,2}:\d{2}(?:\s?[apAP][mM])?$")


def _clean_text(value: str) -> str:
    # Strip control chars and angle brackets to prevent stored XSS / log injection
    cleaned = re.sub(r"[\x00-\x1f\x7f<>]", "", value).strip()
    return cleaned


def _clean_phone(value: str) -> str:
    digits = re.sub(r"\D", "", value)
    if len(digits) < 10 or len(digits) > 15:
        raise ValueError("Enter a valid 10 to 15 digit phone number")
    return digits[-10:]


class DishSize(BaseModel):
    label: str
    price: int = Field(gt=0)


class Dish(BaseModel):
    id: str
    name: str
    category: str
    price: int | None = None
    sizes: List[DishSize] = Field(default_factory=list)
    veg: bool | None = None
    best: bool = False
    description: str | None = None


class CheckoutLine(BaseModel):
    product_id: str = Field(min_length=1, max_length=64, pattern=r"^[a-z0-9-]+$")
    quantity: int = Field(ge=1, le=20)
    size: str | None = Field(default=None, max_length=32)


class MockCheckoutRequest(BaseModel):
    items: List[CheckoutLine] = Field(min_length=1, max_length=50)
    email: str = Field(min_length=5, max_length=254)
    phone: str | None = Field(default=None, max_length=20)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        cleaned = _clean_text(v).lower()
        if not EMAIL_RE.match(cleaned):
            raise ValueError("Enter a valid email address")
        return cleaned

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str | None) -> str | None:
        if v is None or not v.strip():
            return None
        return _clean_phone(v)


class MockCheckoutResponse(BaseModel):
    order_id: str
    status: str
    total: float
    currency: str
    message: str


class BookingRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    phone: str = Field(min_length=7, max_length=20)
    date: str = Field(min_length=10, max_length=10)
    guests: str = Field(min_length=1, max_length=10)
    time: str = Field(min_length=3, max_length=12)
    note: str = Field(default="", max_length=300)

    @field_validator("name", "note")
    @classmethod
    def sanitize_strings(cls, v: str) -> str:
        return _clean_text(v)

    @field_validator("phone")
    @classmethod
    def validate_booking_phone(cls, v: str) -> str:
        return _clean_phone(v)

    @field_validator("date")
    @classmethod
    def validate_date(cls, v: str) -> str:
        if not DATE_RE.match(v.strip()):
            raise ValueError("Date must be YYYY-MM-DD")
        return v.strip()

    @field_validator("time")
    @classmethod
    def validate_time(cls, v: str) -> str:
        cleaned = _clean_text(v)
        if not TIME_RE.match(cleaned):
            raise ValueError("Invalid booking time format")
        return cleaned

    @field_validator("guests")
    @classmethod
    def validate_guests(cls, v: str) -> str:
        cleaned = _clean_text(v)
        if not re.match(r"^(?:\d{1,2}\+?)$", cleaned):
            raise ValueError("Invalid guest count")
        return cleaned


class BookingResponse(BaseModel):
    booking_id: str
    status: str
    message: str
