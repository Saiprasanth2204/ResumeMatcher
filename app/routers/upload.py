"""Resume upload: PDF only, max 3MB, return extracted text."""
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from app.config import get_settings
from app.dependencies import get_current_user
from app.models.user import User
from app.services.resume_parser import extract_text_from_pdf

router = APIRouter(prefix="/upload-resume", tags=["upload"])
settings = get_settings()
MAX_BYTES = settings.max_resume_size_mb * 1024 * 1024


@router.post("")
async def upload_resume(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF files are accepted",
        )
    content = await file.read()
    if len(content) > MAX_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File must be under {settings.max_resume_size_mb}MB",
        )
    try:
        text = extract_text_from_pdf(content)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )
    return {"resume_text": text, "message": "Resume extracted successfully"}
