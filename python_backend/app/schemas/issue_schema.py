from pydantic import BaseModel
from typing import Optional


class IssueCreate(BaseModel):
    title: str
    description: str
    severity: str = "Low"


class IssueResponse(BaseModel):
    id: int
    title: str
    description: str
    severity: str
    status: str
    created_by: int
    created_by_name: str

    class Config:
        from_attributes = True


class IssueStatusUpdate(BaseModel):
    status: Optional[str] = None
