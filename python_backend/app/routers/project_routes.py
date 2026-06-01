from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.project import Project
from app.models.subtask import Subtask
from app.models.team import Team, TeamMember
from app.models.user import User
from app.auth.oauth2 import get_current_user
from app.schemas.project_schema import ProjectCreate, ProjectResponse
from app.utils.serializers import serialize_project

router = APIRouter(
    prefix="/projects",
    tags=["Projects"]
)

ADMIN_ROLES = {"admin", "manager"}


def _user_can_access_project(project: Project, user_id: int, role: str) -> bool:
    if role in ADMIN_ROLES and project.created_by == user_id:
        return True

    if project.team:
        if project.team.leader_id == user_id:
            return True
        if any(member.user_id == user_id for member in project.team.members):
            return True

    return any(task.assigned_to == user_id for task in project.subtasks)


@router.post("/")
def create_project(
    project: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] not in ADMIN_ROLES:
        raise HTTPException(
            status_code=403,
            detail="Only admin can create projects"
        )

    leader = db.query(User).filter(User.id == project.team.leader_id).first()
    if not leader:
        raise HTTPException(status_code=400, detail="Team leader not found")

    member_ids = set(project.team.member_ids)
    member_ids.add(project.team.leader_id)

    if len(member_ids) < 1:
        raise HTTPException(
            status_code=400,
            detail="Team must include at least one employee"
        )

    for member_id in member_ids:
        user = db.query(User).filter(User.id == member_id).first()
        if not user:
            raise HTTPException(
                status_code=400,
                detail=f"Employee with id {member_id} not found"
            )

    new_project = Project(
        title=project.title,
        description=project.description,
        start_date=project.start_date,
        end_date=project.end_date,
        priority=project.priority,
        created_by=current_user["id"],
        status="pending"
    )

    db.add(new_project)
    db.commit()
    db.refresh(new_project)

    new_team = Team(
        name=project.team.name,
        project_id=new_project.id,
        leader_id=project.team.leader_id
    )
    db.add(new_team)
    db.commit()
    db.refresh(new_team)

    for member_id in member_ids:
        db.add(TeamMember(team_id=new_team.id, user_id=member_id))

    for task in project.subtasks:
        if task.assigned_to not in member_ids:
            raise HTTPException(
                status_code=400,
                detail="Subtasks must be assigned to team members"
            )

        db.add(Subtask(
            title=task.title,
            description=task.description,
            assigned_to=task.assigned_to,
            project_id=new_project.id,
            status="pending"
        ))

    db.commit()

    return {
        "message": "Project created successfully",
        "project_id": new_project.id
    }


@router.get("/", response_model=list[ProjectResponse])
def get_projects(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] not in ADMIN_ROLES:
        raise HTTPException(
            status_code=403,
            detail="Only admin can view projects"
        )

    projects = db.query(Project).filter(
        Project.created_by == current_user["id"]
    ).all()
    return [serialize_project(db, project) for project in projects]


@router.get("/my", response_model=list[ProjectResponse])
def get_my_projects(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    user_id = current_user["id"]
    projects = db.query(Project).all()
    my_projects = []

    for project in projects:
        is_team_member = False

        if project.team:
            if project.team.leader_id == user_id:
                is_team_member = True
            else:
                for member in project.team.members:
                    if member.user_id == user_id:
                        is_team_member = True
                        break

        has_assigned_task = any(
            task.assigned_to == user_id for task in project.subtasks
        )

        if is_team_member or has_assigned_task:
            my_projects.append(serialize_project(db, project))

    return my_projects


@router.get("/stats")
def get_project_stats(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] not in ADMIN_ROLES:
        raise HTTPException(
            status_code=403,
            detail="Only admin can view project stats"
        )

    base_query = db.query(Project).filter(
        Project.created_by == current_user["id"]
    )
    total_projects = base_query.count()
    completed_projects = base_query.filter(
        Project.status == "completed"
    ).count()
    pending_projects = base_query.filter(
        Project.status == "pending"
    ).count()

    return {
        "total": total_projects,
        "completed": completed_projects,
        "pending": pending_projects
    }


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    if not _user_can_access_project(
        project,
        current_user["id"],
        current_user["role"]
    ):
        raise HTTPException(status_code=403, detail="Not authorized to view this project")

    return serialize_project(db, project)
