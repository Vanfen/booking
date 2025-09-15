from fastapi import APIRouter, Form
from fastapi.responses import RedirectResponse

router = APIRouter(
    tags=["demo_authentication"]
)

# Auth endpoints (simplified for demo)
@router.post("/token")
async def login(username: str = Form(...), password: str = Form(...)):
    # For demo, any login succeeds
    return {"access_token": "demo_token", "token_type": "bearer"}

@router.get("/auth/logout")
async def logout():
    return RedirectResponse(url="/", status_code=302)
