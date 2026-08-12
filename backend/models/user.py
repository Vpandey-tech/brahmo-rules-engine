from typing import List, Optional
from pydantic import BaseModel

class User(BaseModel):
    id: str
    org_id: str
    name: str
    role: str  # ADMIN, HOD, EDITOR, VIEWER, QUALITY, AUDITOR, etc.
    department: str
    ceiling_level: int
    write_ceiling: Optional[int] = None
    compliance_clearance: List[str] = []
    status: str = "ACTIVE"
