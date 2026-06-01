from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.issue import Issue
from app.models.project import Project
from app.models.user import User
from app.auth.oauth2 import get_current_user
from app.schemas.issue_schema import IssueCreate, IssueResponse

router = APIRouter(
    prefix="/issues",
    tags=["Issues"]
)

ADMIN_ROLES = {"admin", "manager"}


def _get_admin_team_member_ids(db: Session, admin_id: int) -> set[int]:
    member_ids = set()
    projects = db.query(Project).filter(Project.created_by == admin_id).all()

    for project in projects:
        if not project.team:
            continue
        member_ids.add(project.team.leader_id)
        for member in project.team.members:
            member_ids.add(member.user_id)

    return member_ids


def _admin_can_access_issue(db: Session, admin_id: int, issue: Issue) -> bool:
    allowed_ids = _get_admin_team_member_ids(db, admin_id)
    allowed_ids.add(admin_id)
    return issue.created_by in allowed_ids


def _get_issues_for_user(db: Session, current_user: dict) -> list[Issue]:
    if current_user["role"] in ADMIN_ROLES:
        allowed_ids = _get_admin_team_member_ids(db, current_user["id"])
        allowed_ids.add(current_user["id"])
        return db.query(Issue).filter(
            Issue.created_by.in_(allowed_ids)
        ).order_by(Issue.id.desc()).all()

    return db.query(Issue).filter(
        Issue.created_by == current_user["id"]
    ).order_by(Issue.id.desc()).all()


def _to_response(issue: Issue, creator_name: str) -> dict:
    return {
        "id": issue.id,
        "title": issue.title,
        "description": issue.description,
        "severity": issue.severity,
        "status": issue.status,
        "created_by": issue.created_by,
        "created_by_name": creator_name,
    }


@router.get("/", response_model=list[IssueResponse])
def list_issues(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    issues = _get_issues_for_user(db, current_user)
    result = []

    for issue in issues:
        user = db.query(User).filter(User.id == issue.created_by).first()
        creator_name = user.name if user else "Unknown"
        result.append(_to_response(issue, creator_name))

    return result


@router.post("/", response_model=IssueResponse)
def create_issue(
    issue: IssueCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    new_issue = Issue(
        title=issue.title,
        description=issue.description,
        severity=issue.severity,
        status="open",
        created_by=current_user["id"]
    )

    db.add(new_issue)
    db.commit()
    db.refresh(new_issue)

    user = db.query(User).filter(User.id == current_user["id"]).first()
    creator_name = user.name if user else "Unknown"

    return _to_response(new_issue, creator_name)


@router.patch("/{issue_id}/resolve", response_model=IssueResponse)
def resolve_issue(
    issue_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] not in ADMIN_ROLES:
        raise HTTPException(
            status_code=403,
            detail="Only admin can resolve issues"
        )

    issue = db.query(Issue).filter(Issue.id == issue_id).first()

    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found")

    if not _admin_can_access_issue(db, current_user["id"], issue):
        raise HTTPException(status_code=403, detail="Not authorized to resolve this issue")

    if issue.status == "resolved":
        raise HTTPException(
            status_code=400,
            detail="Issue is already resolved"
        )

    issue.status = "resolved"
    db.commit()
    db.refresh(issue)

    user = db.query(User).filter(User.id == issue.created_by).first()
    creator_name = user.name if user else "Unknown"

    return _to_response(issue, creator_name)


@router.delete("/{issue_id}")
def delete_issue(
    issue_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] not in ADMIN_ROLES:
        raise HTTPException(
            status_code=403,
            detail="Only admin can delete issues"
        )

    issue = db.query(Issue).filter(Issue.id == issue_id).first()

    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found")

    if not _admin_can_access_issue(db, current_user["id"], issue):
        raise HTTPException(status_code=403, detail="Not authorized to delete this issue")

    if issue.status != "resolved":
        raise HTTPException(
            status_code=400,
            detail="Only resolved issues can be deleted"
        )

    db.delete(issue)
    db.commit()

    return {"message": "Issue deleted successfully"}
