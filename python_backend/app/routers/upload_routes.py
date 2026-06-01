import os
import shutil

from fastapi import (
    APIRouter,
    Depends,
    UploadFile,
    File,
    HTTPException
)

from sqlalchemy.orm import Session

from app.database import get_db

from app.models.uploaded_file import UploadedFile

from app.auth.oauth2 import (
    get_current_user
)

router = APIRouter(
    prefix="/upload",
    tags=["Uploads"]
)

UPLOAD_DIR = "app/uploads"

os.makedirs(UPLOAD_DIR, exist_ok=True)


@router.post("/project-file")
def upload_project_file(
    project_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):

    filename = file.filename

    filepath = os.path.join(
        UPLOAD_DIR,
        filename
    )

    with open(filepath, "wb") as buffer:
        shutil.copyfileobj(
            file.file,
            buffer
        )

    uploaded = UploadedFile(
        filename=filename,
        filepath=filepath,
        project_id=project_id,
        uploaded_by=current_user["id"]
    )

    db.add(uploaded)

    db.commit()

    return {
        "message": "File uploaded successfully",
        "filename": filename
    }