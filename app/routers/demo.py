from fastapi import APIRouter
from fastapi.responses import JSONResponse

router = APIRouter(
    prefix="/demo",
    tags=["demo"]
)

@router.get("/reset")
async def reset_demo_data():
    return JSONResponse(content={"success": True, "message": "Demo data reset successfully"})

@router.get("/status")
async def get_demo_status():
    return JSONResponse(content={
        "demo_mode": True,
        "storage_type": "localStorage",
        "message": "This is a demo version. All data is stored in your browser's localStorage."
    })
