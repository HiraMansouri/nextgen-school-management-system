"""
NextGen School Management Platform - Master API v1 Router
Aggregates and mounts all sub-domain routers under /api/v1.
"""

from fastapi import APIRouter

from app.api.v1.endpoints import (
    academics,
    assignments,
    assessments,
    attendance_discipline,
    auth,
    chat,
    files,
    online_classes,
    schedules,
)

api_router = APIRouter()

# Mount Authentication & Session endpoints (/api/v1/auth)
api_router.include_router(auth.router)

# Mount File Attachment & Physical Storage endpoints (/api/v1/files)
api_router.include_router(files.router)

# Mount Academic Hierarchy, Course Allocations & Student Enrollment endpoints (/api/v1/academics)
api_router.include_router(academics.router)

# Mount Weekly Timetable, Daily Overrides & Schedule Notification endpoints (/api/v1/schedules)
api_router.include_router(schedules.router)

# Mount Homework Assignments, Submissions & Evaluation endpoints (/api/v1/assignments)
api_router.include_router(assignments.router)

# Mount Attendance Tracking & Student Disciplinary Action endpoints (/api/v1/attendance, /api/v1/discipline)
api_router.include_router(attendance_discipline.router)

# Mount Online Assessment, Continuous Gradebook & Karnameh Report Card endpoints (/api/v1/assessments)
api_router.include_router(assessments.router, prefix="/assessments", tags=["Assessments & Karnameh"])

# Mount Real-Time In-App Messenger, Channels & WebSocket Hub (/api/v1/chat)
api_router.include_router(chat.router, prefix="/chat", tags=["Real-Time Chat & Channels"])

# Mount LiveKit WebRTC Virtual Classrooms & Attendance Telemetry (/api/v1/online-classes)
api_router.include_router(online_classes.router, prefix="/online-classes", tags=["LiveKit WebRTC & Online Classes"])


