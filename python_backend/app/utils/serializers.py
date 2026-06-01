from sqlalchemy.orm import Session

from app.models.user import User
from app.models.project import Project
from app.utils.project_helpers import calculate_project_progress


def get_user_name(db: Session, user_id: int) -> str:
    user = db.query(User).filter(User.id == user_id).first()
    return user.name if user else "Unknown"


def serialize_team(db: Session, team) -> dict | None:
    if not team:
        return None

    leader_name = get_user_name(db, team.leader_id)
    members = []

    for member in team.members:
        user = db.query(User).filter(User.id == member.user_id).first()
        if user:
            members.append({
                "id": user.id,
                "name": user.name,
                "email": user.email
            })

    return {
        "id": team.id,
        "name": team.name,
        "leader_id": team.leader_id,
        "leader_name": leader_name,
        "members": members
    }


def serialize_subtask(db: Session, subtask) -> dict:
    return {
        "id": subtask.id,
        "title": subtask.title,
        "description": subtask.description,
        "status": subtask.status,
        "assigned_to": subtask.assigned_to,
        "assignee_name": get_user_name(db, subtask.assigned_to)
    }


def serialize_project(db: Session, project: Project) -> dict:
    subtasks = [serialize_subtask(db, task) for task in project.subtasks]

    return {
        "id": project.id,
        "title": project.title,
        "description": project.description,
        "start_date": project.start_date,
        "end_date": project.end_date,
        "priority": project.priority,
        "created_by": project.created_by,
        "status": project.status,
        "progress": calculate_project_progress(project.subtasks),
        "team": serialize_team(db, project.team),
        "subtasks": subtasks
    }
