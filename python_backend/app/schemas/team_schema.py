from pydantic import BaseModel
from typing import List, Optional


class TeamCreate(BaseModel):
    name: str
    leader_id: int
    member_ids: List[int]


class TeamMemberResponse(BaseModel):
    id: int
    name: str
    email: str

    class Config:
        from_attributes = True


class TeamResponse(BaseModel):
    id: int
    name: str
    leader_id: int
    leader_name: str
    members: List[TeamMemberResponse] = []

    class Config:
        from_attributes = True
