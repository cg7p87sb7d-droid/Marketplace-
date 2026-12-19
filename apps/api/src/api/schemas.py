from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

ListingStatus = Literal["pending", "published", "rejected"]
AppointmentStatus = Literal["pending", "confirmed", "cancelled"]
BillingStatus = Literal["pending", "invoiced", "paid"]


class ListingCreate(BaseModel):
    brand: str = Field(min_length=1, max_length=80)
    model: str = Field(min_length=1, max_length=80)
    year: int = Field(ge=1900, le=2100)
    price: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    location: str = Field(min_length=1, max_length=120)
    description: str = Field(min_length=1, max_length=2000)
    seller_name: str = Field(min_length=1, max_length=120)
    seller_contact: str = Field(min_length=1, max_length=200)


class ListingRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    brand: str
    model: str
    year: int
    price: Decimal
    location: str
    description: str
    seller_name: str
    status: ListingStatus
    created_at: datetime


class ListingAdminRead(ListingRead):
    seller_contact: str
    updated_at: datetime


class ListingCreated(BaseModel):
    id: int
    status: ListingStatus


class ListingModeration(BaseModel):
    status: ListingStatus


class AppointmentCreate(BaseModel):
    listing_id: int = Field(gt=0)
    buyer_name: str = Field(min_length=1, max_length=120)
    buyer_contact: str = Field(min_length=1, max_length=200)
    preferred_date: date
    preferred_time: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    message: str = Field(default="", max_length=1000)


class AppointmentCreated(BaseModel):
    id: int
    status: AppointmentStatus
    billing_status: BillingStatus


class AppointmentAdminRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    listing_id: int
    buyer_name: str
    buyer_contact: str
    preferred_date: date
    preferred_time: str
    message: str
    status: AppointmentStatus
    billing_status: BillingStatus
    created_at: datetime
    updated_at: datetime


class AppointmentUpdate(BaseModel):
    status: AppointmentStatus | None = None
    billing_status: BillingStatus | None = None
