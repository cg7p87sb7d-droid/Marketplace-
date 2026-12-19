from datetime import date
from decimal import Decimal
from typing import Any

import pytest
from api.dependencies import get_session
from conftest import build_app
from db.models.appointment import Appointment
from db.models.listing import Listing
from env.app import env
from fastapi import FastAPI
from fastapi.testclient import TestClient


class FakeResult:
    def __init__(self, items: list[Any]) -> None:
        self.items = items

    def scalars(self) -> "FakeResult":
        return self

    def all(self) -> list[Any]:
        return self.items


class FakeSession:
    def __init__(self) -> None:
        self.listings: dict[int, Listing] = {}
        self.appointments: dict[int, Appointment] = {}
        self.added: list[Any] = []
        self.commits = 0

    async def get(self, model: type[Any], item_id: int) -> Any:
        if model is Listing:
            return self.listings.get(item_id)
        if model is Appointment:
            return self.appointments.get(item_id)
        return None

    def add(self, item: Any) -> None:
        self.added.append(item)
        if isinstance(item, Listing):
            if item.id is None:
                item.id = max(self.listings, default=0) + 1
            self.listings[item.id] = item
        if isinstance(item, Appointment):
            if item.id is None:
                item.id = max(self.appointments, default=0) + 1
            self.appointments[item.id] = item

    async def commit(self) -> None:
        self.commits += 1

    async def refresh(self, item: Any) -> None:
        return None

    async def execute(self, statement: Any) -> FakeResult:
        entity = statement.column_descriptions[0]["entity"]
        if entity is Listing:
            return FakeResult(list(self.listings.values()))
        if entity is Appointment:
            return FakeResult(list(self.appointments.values()))
        return FakeResult([])


@pytest.fixture
def session() -> FakeSession:
    return FakeSession()


@pytest.fixture
def app(session: FakeSession) -> FastAPI:
    app = build_app()
    app.dependency_overrides[get_session] = lambda: session
    return app


@pytest.fixture
def client(app: FastAPI) -> TestClient:
    return TestClient(app)


def make_listing(listing_id: int = 1, status: str = "published") -> Listing:
    return Listing(
        id=listing_id,
        brand="Yamaha",
        model="MT-07",
        year=2022,
        price=Decimal(6500000),
        location="Cotonou",
        description="Moto en bon état",
        seller_name="Amina",
        seller_contact="+22901000000",
        status=status,
    )


def listing_payload() -> dict[str, Any]:
    return {
        "brand": "Yamaha",
        "model": "MT-07",
        "year": 2022,
        "price": "6500000",
        "location": "Cotonou",
        "description": "Moto en bon état",
        "seller_name": "Amina",
        "seller_contact": "+22901000000",
    }


def appointment_payload() -> dict[str, Any]:
    return {
        "listing_id": 1,
        "buyer_name": "Paul",
        "buyer_contact": "+22902000000",
        "preferred_date": "2026-12-30",
        "preferred_time": "14:30",
        "message": "Je souhaite voir la moto",
    }


def test_create_listing_starts_pending(
    client: TestClient, session: FakeSession
) -> None:
    response = client.post("/api/v1/listings", json=listing_payload())

    assert response.status_code == 201
    assert response.json()["status"] == "pending"
    assert session.added[0].status == "pending"
    assert session.commits == 1


def test_public_listing_does_not_expose_seller_contact(
    client: TestClient, session: FakeSession
) -> None:
    session.listings[1] = make_listing()

    response = client.get("/api/v1/listings/1")

    assert response.status_code == 200
    assert response.json()["brand"] == "Yamaha"
    assert "seller_contact" not in response.json()


def test_pending_listing_is_not_public(
    client: TestClient, session: FakeSession
) -> None:
    session.listings[1] = make_listing(status="pending")

    assert client.get("/api/v1/listings/1").status_code == 404


def test_appointment_requires_a_published_listing(
    client: TestClient, session: FakeSession
) -> None:
    session.listings[1] = make_listing(status="pending")

    response = client.post("/api/v1/appointments", json=appointment_payload())

    assert response.status_code == 404


def test_create_appointment(client: TestClient, session: FakeSession) -> None:
    session.listings[1] = make_listing()

    response = client.post("/api/v1/appointments", json=appointment_payload())

    assert response.status_code == 201
    assert response.json()["status"] == "pending"
    assert response.json()["billing_status"] == "pending"
    assert session.added[0].preferred_date == date(2026, 12, 30)


def test_admin_routes_require_the_configured_key(
    client: TestClient,
    session: FakeSession,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(env, "admin_api_key", "test-admin-key")
    session.listings[1] = make_listing()

    assert client.get("/api/v1/admin/listings").status_code == 401
    assert (
        client.get(
            "/api/v1/admin/listings", headers={"X-Admin-Key": "wrong"}
        ).status_code
        == 401
    )
    response = client.get(
        "/api/v1/admin/listings", headers={"X-Admin-Key": "test-admin-key"}
    )
    assert response.status_code == 200
    assert response.json()[0]["seller_contact"] == "+22901000000"


def test_admin_can_moderate_a_listing(
    client: TestClient,
    session: FakeSession,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(env, "admin_api_key", "test-admin-key")
    listing = make_listing(status="pending")
    session.listings[1] = listing

    response = client.patch(
        "/api/v1/admin/listings/1",
        json={"status": "published"},
        headers={"X-Admin-Key": "test-admin-key"},
    )

    assert response.status_code == 200
    assert listing.status == "published"


def test_admin_can_update_appointment_billing(
    client: TestClient,
    session: FakeSession,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(env, "admin_api_key", "test-admin-key")
    appointment = Appointment(
        id=1,
        listing_id=1,
        buyer_name="Paul",
        buyer_contact="+22902000000",
        preferred_date=date(2026, 12, 30),
        preferred_time="14:30",
        message="",
    )
    session.appointments[1] = appointment

    response = client.patch(
        "/api/v1/admin/appointments/1",
        json={"status": "confirmed", "billing_status": "invoiced"},
        headers={"X-Admin-Key": "test-admin-key"},
    )

    assert response.status_code == 200
    assert appointment.status == "confirmed"
    assert appointment.billing_status == "invoiced"
