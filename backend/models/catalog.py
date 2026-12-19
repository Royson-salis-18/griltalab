from typing import List
from pydantic import BaseModel, Field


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
    product_id: str
    quantity: int = Field(ge=1, le=20)
    size: str | None = None


class MockCheckoutRequest(BaseModel):
    items: List[CheckoutLine] = Field(min_length=1, max_length=50)
    email: str = Field(min_length=3, max_length=254)
    phone: str | None = Field(default=None, max_length=20)


class MockCheckoutResponse(BaseModel):
    order_id: str
    status: str
    total: float
    currency: str
    message: str


class BookingRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    phone: str = Field(min_length=7, max_length=20)
    date: str = Field(min_length=8, max_length=20)
    guests: str = Field(min_length=1, max_length=10)
    time: str = Field(min_length=3, max_length=10)
    note: str = Field(default="", max_length=300)


class BookingResponse(BaseModel):
    booking_id: str
    status: str
    message: str
