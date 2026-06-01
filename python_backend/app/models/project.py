from sqlalchemy import (
    Column,
    Integer,
    String,
    Text
)

from sqlalchemy.orm import relationship

from app.database import Base


class Project(Base):

    __tablename__ = "projects"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    title = Column(
        String,
        nullable=False
    )

    description = Column(Text)

    start_date = Column(String)

    end_date = Column(String)

    priority = Column(String)

    created_by = Column(Integer)

    status = Column(String, default="pending")

    subtasks = relationship(
        "Subtask",
        back_populates="project"
    )

    team = relationship(
        "Team",
        back_populates="project",
        uselist=False
    )