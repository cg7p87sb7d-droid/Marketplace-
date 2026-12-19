import secrets
from typing import Annotated

from env.app import env
from fastapi import Header, HTTPException


def require_admin(x_admin_key: Annotated[str | None, Header()] = None) -> None:
    expected = env.admin_api_key
    if not expected:
        raise HTTPException(status_code=503, detail="Admin key is not configured")
    if x_admin_key is None or not secrets.compare_digest(x_admin_key, expected):
        raise HTTPException(status_code=401, detail="Invalid admin key")
