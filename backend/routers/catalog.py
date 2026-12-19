from datetime import datetime, timezone
from typing import List
from uuid import uuid4

from fastapi import APIRouter, HTTPException

from lib.db import db
from models.catalog import (
    BookingRequest,
    BookingResponse,
    Dish,
    DishSize,
    MockCheckoutRequest,
    MockCheckoutResponse,
)

router = APIRouter()

CATEGORIES = {
    "burgers": "Burgers", "pizza": "Pizza", "grills": "Grills & Mandi", "meals": "Meals",
    "bucket": "Bucket Meals", "chinese": "Chinese & Momos", "shawarma": "Shawarma & Rolls",
    "snacks": "Snacks & Sides", "mojitos": "Mojitos", "shakes": "Milk Shakes", "extras": "Extras",
}


def _dish(
    cat: str,
    dish_id: str,
    name: str,
    price: int | None = None,
    sizes: list[tuple[str, int]] | None = None,
    veg: bool | None = None,
    best: bool = False,
    description: str | None = None,
) -> Dish:
    return Dish(
        id=dish_id,
        name=name,
        category=CATEGORIES[cat],
        price=price,
        sizes=[DishSize(label=label, price=value) for label, value in (sizes or [])],
        veg=veg,
        best=best,
        description=description,
    )


DISHES = [
    _dish("burgers", "kid-burger", "Kid Burger", 79),
    _dish("burgers", "hot-burger", "Hot Burger", 130),
    _dish("burgers", "cheese-burger", "Cheese Burger", 89),
    _dish("burgers", "classic-supreme-crunchy", "Classic Supreme Crunchy", 169),
    _dish("burgers", "cheese-zinger-burger", "Cheese Zinger Burger", 159, best=True),
    _dish("burgers", "king-chicken-burger", "King Chicken Burger", 169, veg=False, best=True),
    _dish("burgers", "classic-crunchy", "Classic Crunchy", 169),
    _dish("burgers", "chicken-burger", "Chicken Burger", 99, veg=False),
    _dish("burgers", "veg-burger", "Veg Burger", 99, veg=True),
    _dish("pizza", "chicken-delight-pizza", "Chicken Delight Pizza", sizes=[("Medium", 209), ("Large", 319)], veg=False, best=True),
    _dish("pizza", "aloha-chicken-pizza", "Aloha Chicken Pizza", sizes=[("Medium", 209), ("Large", 319)], veg=False),
    _dish("pizza", "bbq-chicken-pizza", "BBQ Chicken Pizza", sizes=[("Medium", 209), ("Large", 319)], veg=False),
    _dish("pizza", "garlic-chicken-pizza", "Garlic Chicken Pizza", sizes=[("Medium", 209), ("Large", 319)], veg=False),
    _dish("pizza", "browny-chicken-pizza", "Browny Chicken Pizza", sizes=[("Medium", 209), ("Large", 319)], veg=False),
    _dish("pizza", "mushroom-pizza", "Mushroom Pizza", sizes=[("Medium", 189), ("Large", 299)], veg=True),
    _dish("pizza", "mexican-green-pizza", "Mexican Green Pizza", sizes=[("Medium", 189), ("Large", 299)]),
    _dish("pizza", "margherita-pizza", "Margherita Pizza", sizes=[("Medium", 179), ("Large", 289)], veg=True),
    _dish("grills", "chicken-mandi", "Chicken Mandi", sizes=[("Full", 800), ("Half", 400), ("Quarter", 200)], veg=False, best=True),
    _dish("grills", "alfam-mandi", "Alfam Mandi", sizes=[("Full", 800), ("Half", 400), ("Quarter", 250)], veg=False),
    _dish("grills", "tikka-mandi", "Tikka Mandi", sizes=[("Full", 1000), ("Half", 500), ("Quarter", 250)], veg=False),
    _dish("grills", "mutton-mandi", "Mutton Mandi", sizes=[("Full", 1400), ("Half", 700), ("Quarter", 350)], veg=False),
    _dish("grills", "chicken-al-faham", "Chicken Al-Faham", sizes=[("Full", 480), ("Half", 240), ("Quarter", 120)], veg=False, best=True),
    _dish("grills", "chicken-tikka", "Chicken Tikka", sizes=[("Full", 560), ("Half", 280), ("Quarter", 140)], veg=False),
    _dish("grills", "hariyali-tikka", "Hariyali Tikka", sizes=[("Full", 560), ("Half", 280), ("Quarter", 140)], veg=False),
    _dish("grills", "malai-tikka", "Malai Tikka", sizes=[("Full", 560), ("Half", 280), ("Quarter", 140)], veg=False),
    _dish("meals", "grill-talab-meal", "Grill Talab Meal", 199, veg=False, best=True, description="1 pc chicken, fries, garlic paste, shawarma and salad"),
    _dish("meals", "kids-meal", "Kids Meal", 199, veg=False, description="1 pc chicken, fries, garlic paste, ketchup and Pepsi"),
    _dish("bucket", "dinner-meal", "Dinner Meal", 599, description="6 pc chicken, 3 pc kubhoos, fries, garlic paste, ketchup, coleslaw and 400 ml Pepsi"),
    _dish("bucket", "small-family-meal", "Small Family Meal", 799, description="8 pc chicken, 4 pc kubhoos, fries, garlic paste, ketchup, coleslaw and 400 ml Pepsi"),
    _dish("bucket", "family-meal", "Family Meal", 999, description="10 pc chicken, 5 pc kubhoos, fries, garlic paste, ketchup, coleslaw and 400 ml Pepsi"),
    _dish("bucket", "family-bucket-meal", "Family Bucket Meal", 1099, best=True, description="12 pc chicken, 6 pc kubhoos, fries, coleslaw and 800 ml Pepsi"),
    _dish("bucket", "jumbo-meal", "Jumbo Meal", 1299),
    _dish("bucket", "jumbo-family-meal", "Jumbo Family Meal", 1599),
    _dish("bucket", "party-meal", "Party Meal", 2199),
    _dish("bucket", "party-jumbo-meal", "Party Jumbo Meal", 2699),
    _dish("chinese", "chilly-chicken", "Chilly Chicken", 120, veg=False),
    _dish("chinese", "chicken-manchurian", "Chicken Manchurian", 150, veg=False),
    _dish("chinese", "pepper-chicken", "Pepper Chicken", 130, veg=False),
    _dish("chinese", "chicken-65", "Chicken 65", 120, veg=False),
    _dish("chinese", "chicken-noodles", "Chicken Noodles", 130, veg=False),
    _dish("chinese", "schezwan-noodles", "Schezwan Noodles", 130),
    _dish("chinese", "egg-noodles", "Egg Noodles", 120, veg=False),
    _dish("chinese", "momos", "Momos", 99, best=True),
    _dish("shawarma", "shawarma-roll", "Shawarma Roll", 60, best=True),
    _dish("shawarma", "shawarma-cheese", "Shawarma Cheese", 70),
    _dish("shawarma", "hammus-roll", "Hammus Roll", 80),
    _dish("shawarma", "chicken-meat-shawarma", "Chicken Meat Shawarma", 99, veg=False),
    _dish("shawarma", "cheesy-zinger-roll", "Cheesy Zinger Roll", 99, veg=False),
    _dish("shawarma", "special-roll", "Special Roll", 100),
    _dish("shawarma", "plate-shawarma", "Plate Shawarma", 130, veg=False),
    _dish("shawarma", "cheesy-plate-shawarma", "Cheesy Plate Shawarma", 150, veg=False),
    _dish("shawarma", "classic-wrap", "Classic Wrap", 169),
    _dish("shawarma", "mexican-wrap", "Mexican Wrap", 179),
    _dish("snacks", "french-fries", "French Fries", sizes=[("Medium", 89), ("Large", 109)], veg=True),
    _dish("snacks", "hot-wings-peri-peri", "Hot Wings Peri Peri", sizes=[("6 pieces", 210), ("12 pieces", 320)], veg=False, best=True),
    _dish("snacks", "chicken-strips", "Chicken Strips", sizes=[("3 pieces", 149), ("6 pieces", 249), ("8 pieces", 349), ("12 pieces", 549)], veg=False),
    _dish("snacks", "chicken-nuggets", "Chicken Nuggets", 99, veg=False),
    _dish("snacks", "veg-nuggets", "Veg Nuggets", 99, veg=True),
    _dish("snacks", "choice-piece", "Choice Piece", 99, veg=False),
    _dish("snacks", "one-piece", "One Piece", 59, veg=False),
    _dish("mojitos", "zon-mojito", "Zon Mojito", 80, veg=True),
    _dish("mojitos", "manama-lime", "Manama Lime", 90, veg=True),
    _dish("mojitos", "blue-berry", "Blue Berry", 80, veg=True),
    _dish("mojitos", "water-melon", "Water Melon", 80, veg=True),
    _dish("mojitos", "green-apple", "Green Apple", 80, veg=True),
    _dish("mojitos", "peach", "Peach", 90, veg=True),
    _dish("mojitos", "passion-fruit", "Passion Fruit", 100, veg=True, best=True),
    _dish("shakes", "shake-chiku", "Chiku", 80, veg=True),
    _dish("shakes", "shake-apple", "Apple", 80, veg=True),
    _dish("shakes", "shake-musk-melon", "Musk Melon", 80, veg=True),
    _dish("shakes", "shake-banana", "Banana", 80, veg=True),
    _dish("shakes", "shake-water-melon", "Water Melon", 80, veg=True),
    _dish("shakes", "shake-dragon-fruit", "Dragon Fruit", 80, veg=True),
    _dish("shakes", "shake-mango", "Mango", 80, veg=True),
    _dish("extras", "bun", "Bun", 15, veg=True),
    _dish("extras", "parota", "Parota", 20, veg=True),
    _dish("extras", "mayonnaise", "Mayonnaise", 20, veg=True),
    _dish("extras", "cheese", "Cheese", 10, veg=True),
    _dish("extras", "kubhoos", "Kubhoos", 10, veg=True),
    _dish("extras", "extra-cheese-topping", "Extra Cheese Topping", 40, veg=True),
    _dish("extras", "extra-chicken-topping", "Extra Chicken Topping", 50, veg=False),
]

DISH_BY_ID = {dish.id: dish for dish in DISHES}


@router.get("/products", response_model=List[Dish])
async def get_products() -> List[Dish]:
    return DISHES


@router.post("/checkout/mock", response_model=MockCheckoutResponse)
async def mock_checkout(payload: MockCheckoutRequest) -> MockCheckoutResponse:
    total = 0
    normalized_items = []
    for item in payload.items:
        dish = DISH_BY_ID.get(item.product_id)
        if not dish:
            raise HTTPException(status_code=400, detail="One or more dishes are no longer available")
        price = dish.price
        if item.size:
            match = next((size.price for size in dish.sizes if size.label == item.size), None)
            if match is None:
                raise HTTPException(status_code=400, detail="That dish size is not available")
            price = match
        if price is None:
            price = dish.sizes[0].price
        total += price * item.quantity
        normalized_items.append({"product_id": dish.id, "name": dish.name, "size": item.size, "quantity": item.quantity, "unit_price": price})

    order_id = f"GT-{uuid4().hex[:8].upper()}"
    await db.mock_orders.insert_one({
        "order_id": order_id,
        "email": payload.email,
        "phone": payload.phone,
        "items": normalized_items,
        "total": total,
        "status": "demo_confirmed",
        "created_at": datetime.now(timezone.utc),
    })
    return MockCheckoutResponse(
        order_id=order_id,
        status="demo_confirmed",
        total=total,
        currency="INR",
        message="Demo order received. Razorpay payment will be connected when enabled.",
    )


@router.post("/bookings", response_model=BookingResponse)
async def create_booking(payload: BookingRequest) -> BookingResponse:
    booking_id = f"TB-{uuid4().hex[:7].upper()}"
    await db.bookings.insert_one({
        "booking_id": booking_id,
        **payload.model_dump(),
        "status": "requested",
        "created_at": datetime.now(timezone.utc),
    })
    return BookingResponse(
        booking_id=booking_id,
        status="requested",
        message=f"Table request received for {payload.date} at {payload.time}.",
    )
