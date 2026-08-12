import sys
import os
from typing import List, Optional, Dict, Any

# Ensure backend directory and workspace root are in sys.path
backend_dir = os.path.dirname(os.path.abspath(__file__))
workspace_dir = os.path.dirname(backend_dir)
for d in [backend_dir, workspace_dir]:
    if d not in sys.path:
        sys.path.insert(0, d)

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

try:
    from database import db
    from pipeline.orchestrator import run_pipeline_for_user
except ImportError:
    from backend.database import db
    from backend.pipeline.orchestrator import run_pipeline_for_user

app = FastAPI(
    title="BRAHMO Rules Engine API",
    description="Layer 2 Knowledge Graph Permission Filtering Engine (Zero-LLM)",
    version="1.0.0"
)

# CORS middleware for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class RunPipelineRequest(BaseModel):
    user_id: str
    enable_zone2: bool = True

class ComparePipelineRequest(BaseModel):
    user_ids: List[str]
    enable_zone2: bool = True

class AddUserRequest(BaseModel):
    id: str
    org_id: str = "supra"
    name: str
    role: str
    department: str
    ceiling_level: int
    write_ceiling: Optional[int] = None
    compliance_clearance: List[str] = []

@app.get("/")
def read_root():
    return {
        "status": "online",
        "system": "BRAHMO Rules Engine",
        "layer": "Layer 2 - Filtering & Candidate Set Generation",
        "zero_llm": True
    }

@app.get("/api/users")
def get_users():
    """List all user profiles from database."""
    return db.get_all_users()

@app.post("/api/users/add")
def add_user(req: AddUserRequest):
    """Add a new user profile dynamically (test unseen user feature)."""
    existing_users = db.get_all_users()
    req_name_clean = req.name.strip().lower()
    for u in existing_users:
        if u.get('name', '').strip().lower() == req_name_clean:
            raise HTTPException(
                status_code=400, 
                detail=f"You have entered the same name: '{req.name}'. A user profile with this name already exists."
            )
    user_data = req.dict()
    db.add_user(user_data)
    return {"status": "success", "user": db.get_user(req.id)}

@app.get("/api/hierarchy")
def get_hierarchy():
    """Retrieve 15-level DAG structure for visualization."""
    return db.get_all_hierarchy_levels()

@app.get("/api/nodes")
def get_nodes():
    """Retrieve raw knowledge nodes."""
    return db.get_all_nodes()

@app.post("/api/pipeline/run")
def run_pipeline(req: RunPipelineRequest):
    """Run full 6-stage filtering pipeline for a user."""
    try:
        res = run_pipeline_for_user(req.user_id, req.enable_zone2)
        return res
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Pipeline error: {str(e)}")

@app.post("/api/pipeline/compare")
def compare_pipeline(req: ComparePipelineRequest):
    """Run pipeline for multiple users for side-by-side comparison view."""
    results = []
    for u_id in req.user_ids:
        try:
            res = run_pipeline_for_user(u_id, req.enable_zone2)
            results.append(res)
        except Exception as e:
            results.append({"user": u_id, "error": str(e)})
    return results

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
