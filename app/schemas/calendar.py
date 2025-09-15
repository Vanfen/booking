from pydantic import BaseModel, ConfigDict
from typing import Dict, Any

class CalendarEvent(BaseModel):
    model_config = ConfigDict(arbitrary_types_allowed=True)
    
    id: int
    title: str
    start: str
    extendedProps: Dict[str, Any] 