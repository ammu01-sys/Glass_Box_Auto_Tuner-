from pydantic import BaseModel
from typing import Any, Optional

class APIResponseEnvelope(BaseModel):
    status: str
    data: Optional[Any] = None
    message: str = ""
