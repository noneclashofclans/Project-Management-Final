from sqlalchemy import (
    Column,
    Integer,
    String,
    ForeignKey
)

from sqlalchemy.orm import relationship

from app.database import Base


class Subtask(Base):

    __tablename__ = "subtasks"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    title = Column(
        String,
        nullable=False
    )

    description = Column(String)

    status = Column(
        String,
        default="Pending"
    )

    project_id = Column(
        Integer,
        ForeignKey("projects.id")
    )

    assigned_to = Column(
        Integer,
        ForeignKey("users.id")
    )

    project = relationship(
        "Project",
        back_populates="subtasks"
    )