from datetime import UTC, date, datetime

from sqlalchemy import Column, DateTime
from sqlmodel import Field, SQLModel


class Appointment(SQLModel, table=True):
    __tablename__ = "appointments"

    id: int | None = Field(default=None, primary_key=True)
    listing_id: int = Field(index=True)
    buyer_name: str = Field(max_length=120)
    buyer_contact: str = Field(max_length=200)
    preferred_date: date = Field(nullable=False)
    preferred_time: str = Field(max_length=5)
    message: str = Field(default="", max_length=1000)
    status: str = Field(default="pending", max_length=20, index=True)
    billing_status: str = Field(default="pending", max_length=20, index=True)
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(UTC),
        sa_column=Column(DateTime(timezone=True), nullable=False),
    )
    updated_at: datetime = Field(
        default_factory=lambda: datetime.now(UTC),
        sa_column=Column(DateTime(timezone=True), nullable=False),
    )
