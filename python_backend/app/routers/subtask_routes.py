from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.database import get_db
from app.models.subtask import Subtask
from app.models.task_update import TaskUpdate
from app.models.team import TeamMember
from app.models.project import Project
from app.auth.oauth2 import get_current_user
from app.utils.project_helpers import (
    check_and_notify_project_completion,
    normalize_status
)

router = APIRouter(
    prefix="/subtasks",
    tags=["Subtasks"]
)


class StatusUpdate(BaseModel):
    status: str
    progress: int
    comment: str


@router.get("/my-tasks")
def get_my_tasks(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    tasks = db.query(Subtask).filter(
        Subtask.assigned_to == current_user["id"]
    ).all()
    return tasks


@router.patch("/{task_id}/complete")
def complete_subtask(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    task = db.query(Subtask).filter(Subtask.id == task_id).first()

    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    project = db.query(Project).filter(Project.id == task.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    user_id = current_user["id"]
    role = current_user["role"]

    is_authorized = False
    if role in {"admin", "manager"} and project.created_by == user_id:
        is_authorized = True
    elif project.team:
        if project.team.leader_id == user_id:
            is_authorized = True
        elif any(member.user_id == user_id for member in project.team.members):
            is_authorized = True
    elif task.assigned_to == user_id:
        is_authorized = True

    if not is_authorized:
        raise HTTPException(status_code=403, detail="Not authorized to update this subtask")

    is_completed_now = normalize_status(task.status) == "completed"
    new_status = "pending" if is_completed_now else "completed"
    task.status = new_status
    db.add(task)

    db.add(TaskUpdate(
        comment="Marked as pending" if is_completed_now else "Marked as completed",
        progress=0 if is_completed_now else 100,
        subtask_id=task.id,
        employee_id=user_id
    ))

    db.commit()

    project_completed = check_and_notify_project_completion(db, task.project_id)

    return {
        "message": f"Subtask marked as {new_status}",
        "status": new_status,
        "project_completed": project_completed
    }


@router.put("/{task_id}/status")
def update_task_status(
    task_id: int,
    body: StatusUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    task = db.query(Subtask).filter(Subtask.id == task_id).first()

    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    project = db.query(Project).filter(Project.id == task.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    user_id = current_user["id"]
    role = current_user["role"]

    is_authorized = False
    if role in {"admin", "manager"} and project.created_by == user_id:
        is_authorized = True
    elif project.team:
        if project.team.leader_id == user_id:
            is_authorized = True
        elif any(member.user_id == user_id for member in project.team.members):
            is_authorized = True
    elif task.assigned_to == user_id:
        is_authorized = True

    if not is_authorized:
        raise HTTPException(status_code=403, detail="Not authorized to update this subtask")

    task.status = body.status

    db.add(TaskUpdate(
        comment=body.comment,
        progress=body.progress,
        subtask_id=task.id,
        employee_id=user_id
    ))

    db.commit()

    check_and_notify_project_completion(db, task.project_id)

    return {"message": "Task updated successfully"}
