from fastapi import APIRouter

from app.email.router import router as email_router
from app.notes.router import router as notes_router

api_router = APIRouter()
api_router.include_router(email_router)
api_router.include_router(notes_router)

for router_path, attr_name in [
    ("app.tasks.router", "router"),
    ("app.calendar.router", "router"),
    ("app.memory.router", "router"),
    ("app.approvals.router", "router"),
]:
    try:
        mod = __import__(router_path, fromlist=[attr_name])
        sub_router = getattr(mod, attr_name, None)
        if sub_router is not None:
            api_router.include_router(sub_router)
    except ImportError:
        pass
