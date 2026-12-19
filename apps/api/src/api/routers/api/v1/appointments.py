from db.models.appointment import Appointment
from db.models.listing import Listing
from fastapi import APIRouter, HTTPException

from api.dependencies import SessionDep
from api.schemas import AppointmentCreate, AppointmentCreated

router = APIRouter(tags=["appointments"])


@router.post(
    "",
    operation_id="create_appointment",
    status_code=201,
    response_model=AppointmentCreated,
)
async def create_appointment(
    data: AppointmentCreate, session: SessionDep
) -> AppointmentCreated:
    listing = await session.get(Listing, data.listing_id)
    if listing is None or listing.status != "published":
        raise HTTPException(status_code=404, detail="Listing not found")
    appointment = Appointment(
        **data.model_dump(), status="pending", billing_status="pending"
    )
    session.add(appointment)
    await session.commit()
    await session.refresh(appointment)
    assert appointment.id is not None
    return AppointmentCreated(
        id=appointment.id, status="pending", billing_status="pending"
    )
