from datetime import UTC, datetime
from typing import Annotated

from db.models.listing import Listing
from fastapi import APIRouter, HTTPException, Path, Query
from sqlmodel import select

from api.dependencies import SessionDep
from api.schemas import ListingAdminRead, ListingModeration, ListingStatus

router = APIRouter(tags=["admin", "listings"])


@router.get(
    "", operation_id="admin_list_listings", response_model=list[ListingAdminRead]
)
async def admin_list_listings(
    session: SessionDep,
    status: Annotated[ListingStatus | None, Query()] = None,
) -> list[ListingAdminRead]:
    statement = select(Listing).order_by(Listing.created_at.desc())
    if status is not None:
        statement = statement.where(Listing.status == status)
    result = await session.execute(statement)
    return [
        ListingAdminRead.model_validate(listing) for listing in result.scalars().all()
    ]


@router.patch(
    "/{listing_id}", operation_id="moderate_listing", response_model=ListingAdminRead
)
async def moderate_listing(
    listing_id: Annotated[int, Path(gt=0)],
    data: ListingModeration,
    session: SessionDep,
) -> ListingAdminRead:
    listing = await session.get(Listing, listing_id)
    if listing is None:
        raise HTTPException(status_code=404, detail="Listing not found")
    listing.status = data.status
    listing.updated_at = datetime.now(UTC)
    session.add(listing)
    await session.commit()
    await session.refresh(listing)
    return ListingAdminRead.model_validate(listing)
