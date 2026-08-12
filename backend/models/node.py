from typing import List, Optional
from pydantic import BaseModel

class KnowledgeNode(BaseModel):
    id: str
    org_id: str
    hierarchy_level_id: str
    type: str  # CONSTRAINT, DECISION, ANTI_PATTERN, FACT
    title: str
    content: str
    importance: float
    zone: int
    status: str  # ACTIVE, REVIEW_REQUIRED, SUPERSEDED, EXPIRED, LEGAL_HOLD
    derivability_score: float
    compliance_tags: List[str] = []
    valid_until: Optional[str] = None
    superseded_by: Optional[str] = None
    department: Optional[str] = None
    created_by: Optional[str] = None

class AnnotatedCandidateNode(KnowledgeNode):
    hierarchy_level: int
    distance_from_entry: int
    compression_hint: str  # FULL, COMPRESSED, CONSTRAINT_ONLY
