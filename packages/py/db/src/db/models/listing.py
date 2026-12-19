from datetime import UTC, datetime
from decimal import Decimal

from sqlalchemy import Column, DateTime, Numeric
from sqlmodel import Field, SQLModel


class Listing(SQLModel, table=True):
    __tablename__ = "listings"

    id: int | None = Field(default=None, primary_key=True)
    brand: str = Field(max_length=80, index=True)
    model: str = Field(max_length=80)
    year: int = Field(ge=1900, le=2100)
    price: Decimal = Field(sa_column=Column(Numeric(12, 2), nullable=False))
    location: str = Field(max_length=120, index=True)
    description: str = Field(max_length=2000)
    seller_name: str = Field(max_length=120)
    seller_contact: str = Field(max_length=200)
    status: str = Field(default="pending", max_length=20, index=True)
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(UTC),
        sa_column=Column(DateTime(timezone=True), nullable=False),
    )
    updated_at: datetime = Field(
        default_factory=lambda: datetime.now(UTC),
        sa_column=Column(DateTime(timezone=True), nullable=False),
    )
