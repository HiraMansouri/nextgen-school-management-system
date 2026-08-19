"""
NextGen School Management Platform - File Management Endpoints
Provides authenticated file uploads, magic byte validation, and secure streaming downloads.
"""

from typing import Optional
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from app.api.deps import get_current_active_user
from app.models.user import User
from app.services.storage_service import storage_service

router = APIRouter(prefix="/files", tags=["File Storage & Attachments"])


class FileAttachmentMetadata(BaseModel):
    """Metadata response after successful secure file upload."""
    file_id: str = Field(..., description="Unique UUID identifier for the file")
    original_filename: str = Field(..., description="Original client-supplied filename")
    stored_filename: str = Field(..., description="Sanitized UUID stored filename on disk")
    extension: str = Field(..., description="Normalized file extension")
    file_size: int = Field(..., description="File size in bytes")
    content_type: str = Field(..., description="MIME content type")
    download_url: str = Field(..., description="API download endpoint path")
    created_at: str = Field(..., description="ISO 8601 UTC creation timestamp")


@router.post(
    "/upload",
    response_model=FileAttachmentMetadata,
    status_code=status.HTTP_201_CREATED,
    summary="Upload File Attachment",
    description="Uploads and sanitizes a physical file (PDF, DOCX, ZIP, JPG, PNG) with magic byte validation.",
)
async def upload_file(
    file: UploadFile = File(..., description="Binary file payload"),
    current_user: User = Depends(get_current_active_user),
) -> FileAttachmentMetadata:
    """Authenticated file upload endpoint with defensive security verification."""
    result = await storage_service.save_file(upload_file=file)
    
    download_url = f"/api/v1/files/{result['stored_filename']}/download"
    
    return FileAttachmentMetadata(
        file_id=result["file_id"],
        original_filename=result["original_filename"],
        stored_filename=result["stored_filename"],
        extension=result["extension"],
        file_size=result["file_size"],
        content_type=result["content_type"],
        download_url=download_url,
        created_at=result["created_at"],
    )


@router.get(
    "/{stored_filename}/download",
    response_class=FileResponse,
    summary="Download File Attachment",
    description="Streams a verified physical file attachment with path traversal defense.",
)
async def download_file(
    stored_filename: str,
    current_user: User = Depends(get_current_active_user),
) -> FileResponse:
    """Authenticated file download endpoint."""
    physical_path = storage_service.get_physical_path(stored_filename)
    
    return FileResponse(
        path=physical_path,
        filename=stored_filename,
        media_type="application/octet-stream",
    )
