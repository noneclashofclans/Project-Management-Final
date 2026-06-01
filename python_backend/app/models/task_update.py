from sqlalchemy import Column, Integer, String, ForeignKey
from app.database import Base


class TaskUpdate(Base):
    __tablename__ = "task_updates"

    id = Column(Integer, primary_key=True, index=True)

    comment = Column(String)

    progress = Column(Integer)

    subtask_id = Column(
        Integer,
        ForeignKey("subtasks.id")
    )

    employee_id = Column(
        Integer,
        ForeignKey("users.id")
    )