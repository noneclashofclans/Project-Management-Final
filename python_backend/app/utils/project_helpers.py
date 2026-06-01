from sqlalchemy.orm import Session

from app.models.project import Project
from app.models.notification import Notification
from app.models.subtask import Subtask


def normalize_status(status: str) -> str:
    return (status or "pending").lower()


def calculate_project_progress(subtasks: list[Subtask]) -> int:
    if not subtasks:
        return 0
    completed = sum(
        1 for task in subtasks if normalize_status(task.status) == "completed"
    )
    return round((completed / len(subtasks)) * 100)


def check_and_notify_project_completion(db: Session, project_id: int) -> bool:
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        return False

    progress = calculate_project_progress(project.subtasks)
    if progress < 100:
        if normalize_status(project.status) == "completed":
            project.status = "pending"
            db.add(project)
            db.commit()
        return False

    if normalize_status(project.status) == "completed":
        return False

    project.status = "completed"
    db.add(project)

    existing = db.query(Notification).filter(
        Notification.project_id == project_id,
        Notification.message.like("%100% complete%")
    ).first()

    if not existing:
        notification = Notification(
            project_id=project.id,
            message=f'Project "{project.title}" is 100% complete! All subtasks are done.',
            is_read=False
        )
        db.add(notification)

    db.commit()
    return True
