from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.auth.oauth2 import get_current_user

router = APIRouter(
    prefix="/users",
    tags=["Users"]
)

ADMIN_ROLES = {"admin", "manager"}


@router.get("/employees")
def list_employees(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """All registered non-admin users (team candidates who can log in)."""
    employees = (
        db.query(User)
        .filter(User.role.notin_(list(ADMIN_ROLES)))
        .order_by(User.name.asc())
        .all()
    )

    return [
        {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role
        }
        for user in employees
    ]
