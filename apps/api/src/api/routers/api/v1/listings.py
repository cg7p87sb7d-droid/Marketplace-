from decimal import Decimal
from typing import Annotated

from db.models.listing import Listing
from fastapi import APIRouter, HTTPException, Path, Query
from sqlmodel import select

from api.dependencies import SessionDep
from api.schemas import ListingCreate, ListingCreated, ListingRead

router = APIRouter(tags=["listings"])


@router.get("", operation_id="list_listings", response_model=list[ListingRead])
async def list_listings(
    session: SessionDep,
    brand: Annotated[str | None, Query(max_length=80)] = None,
    model: Annotated[str | None, Query(max_length=80)] = None,
    location: Annotated[str | None, Query(max_length=120)] = None,
    max_price: Annotated[Decimal | None, Query(gt=0)] = None,
    min_year: Annotated[int | None, Query(ge=1900, le=2100)] = None,
    max_year: Annotated[int | None, Query(ge=1900, le=2100)] = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
) -> list[ListingRead]:
    statement = select(Listing).where(Listing.status == "published")
    if brand:
        statement = statement.where(Listing.brand.ilike(f"%{brand}%"))
    if model:
        statement = statement.where(Listing.model.ilike(f"%{model}%"))
    if location:
        statement = statement.where(Listing.location.ilike(f"%{location}%"))
    if max_price is not None:
        statement = statement.where(Listing.price <= max_price)
    if min_year is not None:
        statement = statement.where(Listing.year >= min_year)
    if max_year is not None:
        statement = statement.where(Listing.year <= max_year)
    statement = statement.order_by(Listing.created_at.desc()).limit(limit)
    result = await session.execute(statement)
    return [ListingRead.model_validate(listing) for listing in result.scalars().all()]


@router.get("/{listing_id}", operation_id="get_listing", response_model=ListingRead)
async def get_listing(
    listing_id: Annotated[int, Path(gt=0)],
    session: SessionDep,
) -> ListingRead:
    listing = await session.get(Listing, listing_id)
    if listing is None or listing.status != "published":
        raise HTTPException(status_code=404, detail="Listing not found")
    return ListingRead.model_validate(listing)


@router.post(
    "", operation_id="create_listing", status_code=201, response_model=ListingCreated
)
async def create_listing(data: ListingCreate, session: SessionDep) -> ListingCreated:
    listing = Listing(**data.model_dump(), status="pending")
    session.add(listing)
    await session.commit()
    await session.refresh(listing)
    assert listing.id is not None
    return ListingCreated(id=listing.id, status="pending")
