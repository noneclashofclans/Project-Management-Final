from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine

from app.models.user import User
from app.models.project import Project
from app.models.subtask import Subtask
from app.models.task_update import TaskUpdate
from app.models.uploaded_file import UploadedFile
from app.models.issue import Issue
from app.models.team import Team, TeamMember
from app.models.notification import Notification

from app.routers.auth_routes import (
    router as auth_router
)

from app.routers.project_routes import (
    router as project_router
)

from app.routers.subtask_routes import (
    router as subtask_router
)

from app.routers.upload_routes import (
    router as upload_router
)

from app.routers.issue_routes import (
    router as issue_router
)

from app.routers.user_routes import (
    router as user_router
)

from app.routers.notification_routes import (
    router as notification_router
)


def migrate_db():
    import sqlite3

    conn = sqlite3.connect("project_management.db")
    cursor = conn.cursor()
    columns = {
        row[1] for row in cursor.execute("PRAGMA table_info(projects)").fetchall()
    }

    if "status" not in columns:
        cursor.execute(
            "ALTER TABLE projects ADD COLUMN status VARCHAR DEFAULT 'pending'"
        )
        conn.commit()

    conn.close()


migrate_db()
Base.metadata.create_all(bind=engine)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)

app.include_router(project_router)

app.include_router(subtask_router)

app.include_router(upload_router)

app.include_router(issue_router)

app.include_router(user_router)

app.include_router(notification_router)


@app.get("/")
def home():
    return {
        "message": "Project Management API Running"
    }