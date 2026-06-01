from pydantic import BaseModel
from typing import List, Optional

from app.schemas.team_schema import TeamCreate, TeamResponse


class SubtaskCreate(BaseModel):
    title: str
    description: str = ""
    assigned_to: int


class ProjectCreate(BaseModel):
    title: str
    description: str
    start_date: str
    end_date: str
    priority: str
    team: TeamCreate
    subtasks: List[SubtaskCreate] = []


class SubtaskResponse(BaseModel):
    id: int
    title: str
    description: Optional[str] = ""
    status: Optional[str] = "pending"
    assigned_to: Optional[int] = None
    assignee_name: Optional[str] = None

    class Config:
        from_attributes = True


class ProjectResponse(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    priority: Optional[str] = None
    created_by: Optional[int] = None
    status: Optional[str] = "pending"
    progress: int = 0
    team: Optional[TeamResponse] = None
    subtasks: List[SubtaskResponse] = []

    class Config:
        from_attributes = True