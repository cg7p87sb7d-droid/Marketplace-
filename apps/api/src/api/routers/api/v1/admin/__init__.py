from fastapi import Depends, params

from api.security import require_admin

segment = "admin"
dependencies: tuple[params.Depends, ...] = (Depends(require_admin),)
