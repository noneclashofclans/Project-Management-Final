from sqlalchemy import Column, Integer, String, Text, ForeignKey
from sqlalchemy.orm import relationship

from app.database import Base


class Issue(Base):
    __tablename__ = "issues"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    severity = Column(String, default="Low")
    status = Column(String, default="open")
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)

    creator = relationship("User", backref="issues")
