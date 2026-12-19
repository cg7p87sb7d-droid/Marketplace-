from datetime import UTC, datetime
from typing import Annotated

from db.models.appointment import Appointment
from fastapi import APIRouter, HTTPException, Path, Query
from sqlmodel import select

from api.dependencies import SessionDep
from api.schemas import (
    AppointmentAdminRead,
    AppointmentStatus,
    AppointmentUpdate,
    BillingStatus,
)

router = APIRouter(tags=["admin", "appointments"])


@router.get(
    "",
    operation_id="admin_list_appointments",
    response_model=list[AppointmentAdminRead],
)
async def admin_list_appointments(
    session: SessionDep,
    status: Annotated[AppointmentStatus | None, Query()] = None,
    billing_status: Annotated[BillingStatus | None, Query()] = None,
) -> list[AppointmentAdminRead]:
    statement = select(Appointment).order_by(Appointment.created_at.desc())
    if status is not None:
        statement = statement.where(Appointment.status == status)
    if billing_status is not None:
        statement = statement.where(Appointment.billing_status == billing_status)
    result = await session.execute(statement)
    return [
        AppointmentAdminRead.model_validate(appointment)
        for appointment in result.scalars().all()
    ]


@router.patch(
    "/{appointment_id}",
    operation_id="update_appointment",
    response_model=AppointmentAdminRead,
)
async def update_appointment(
    appointment_id: Annotated[int, Path(gt=0)],
    data: AppointmentUpdate,
    session: SessionDep,
) -> AppointmentAdminRead:
    appointment = await session.get(Appointment, appointment_id)
    if appointment is None:
        raise HTTPException(status_code=404, detail="Appointment not found")
    changes = data.model_dump(exclude_unset=True)
    for field, value in changes.items():
        setattr(appointment, field, value)
    appointment.updated_at = datetime.now(UTC)
    session.add(appointment)
    await session.commit()
    await session.refresh(appointment)
    return AppointmentAdminRead.model_validate(appointment)
