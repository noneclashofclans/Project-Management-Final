from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.notification import Notification
from app.models.project import Project
from app.auth.oauth2 import get_current_user
from app.schemas.notification_schema import NotificationResponse

router = APIRouter(
    prefix="/notifications",
    tags=["Notifications"]
)

ADMIN_ROLES = {"admin", "manager"}


@router.get("/", response_model=list[NotificationResponse])
def get_notifications(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] not in ADMIN_ROLES:
        return []

    return db.query(Notification).join(Project).filter(
        Project.created_by == current_user["id"]
    ).order_by(
        Notification.created_at.desc()
    ).all()


@router.patch("/{notification_id}/read")
def mark_notification_read(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] not in ADMIN_ROLES:
        return {"message": "No notifications to update"}

    notification = db.query(Notification).filter(
        Notification.id == notification_id
    ).first()

    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")

    notification.is_read = True
    db.commit()

    return {"message": "Notification marked as read"}
