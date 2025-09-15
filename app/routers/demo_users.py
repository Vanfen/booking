from fastapi import APIRouter
from fastapi.responses import JSONResponse

from ..schemas.demo import UserCreate, UserUpdate


router = APIRouter(
    prefix="/users",
    tags=["demo_users"]
)

@router.get("")
async def get_users():
    return JSONResponse(content={"users": "handled_by_javascript"})

@router.get("/clients")
async def get_clients():
    return JSONResponse(content={"clients": "handled_by_javascript"})

@router.get("/employees")
async def get_employees():
    return JSONResponse(content={"employees": "handled_by_javascript"})

@router.post("/create_client")
async def create_client(user_data: UserCreate):
    return JSONResponse(content={"success": True, "message": "Client created successfully"})

@router.post("/create_employee")
async def create_employee(user_data: UserCreate):
    return JSONResponse(content={"success": True, "message": "Employee created successfully"})

@router.put("/update_client/{client_id}")
async def update_client(client_id: int, user_data: UserUpdate):
    return JSONResponse(content={"success": True, "message": "Client updated successfully"})

@router.put("/update_employee/{employee_id}")
async def update_employee(employee_id: int, user_data: UserUpdate):
    return JSONResponse(content={"success": True, "message": "Employee updated successfully"})

@router.delete("/delete_client/{client_id}")
async def delete_client(client_id: int):
    return JSONResponse(content={"success": True, "message": "Client deleted successfully"})

@router.delete("/delete_employee/{employee_id}")
async def delete_employee(employee_id: int):
    return JSONResponse(content={"success": True, "message": "Employee deleted successfully"})

@router.post("/update_profile")
async def update_profile():
    # For demo, this just returns success
    # The real updates are handled by localStorage in the frontend
    return JSONResponse(content={"success": True, "message": "Profile updated successfully"})
