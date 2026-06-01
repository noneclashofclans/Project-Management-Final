from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db

from app.models.user import User

from app.schemas.user_schema import (
    UserCreate,
    UserLogin
)

from app.auth.hashing import (
    hash_password,
    verify_password
)

from app.auth.jwt_handler import (
    create_access_token
)

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)

MANAGER_ROLES = {"admin", "manager"}


def is_manager_role(role: str) -> bool:
    return role in MANAGER_ROLES


@router.post("/register")
def register(
    user: UserCreate,
    db: Session = Depends(get_db)
):

    existing_user = db.query(User).filter(
        User.email == user.email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email already exists"
        )

    new_user = User(
        name=user.name,
        email=user.email,
        password=hash_password(user.password),
        role=user.role
    )

    db.add(new_user)

    db.commit()

    db.refresh(new_user)

    return {
        "message": "User registered successfully"
    }


@router.post("/login")
def login(
    user: UserLogin,
    db: Session = Depends(get_db)
):

    db_user = db.query(User).filter(
        User.email == user.email
    ).first()

    if not db_user:
        raise HTTPException(
            status_code=401,
            detail="Invalid email"
        )

    if not verify_password(
        user.password,
        db_user.password
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid password"
        )

    account_is_manager = is_manager_role(db_user.role)
    login_as_manager = user.role == "manager"

    if login_as_manager != account_is_manager:
        account_type = "Manager" if account_is_manager else "Employee"
        raise HTTPException(
            status_code=403,
            detail=f"This account is registered as {account_type}. Please log in using the {account_type} option."
        )

    token = create_access_token({
        "id": db_user.id,
        "role": db_user.role,
        "name": db_user.name,
        "email": db_user.email
    })

    return {
    "access_token": token,
    "token_type": "bearer",
    "user": {
        "id": db_user.id,
        "name": db_user.name,
        "email": db_user.email,
        "role": db_user.role
    }
}