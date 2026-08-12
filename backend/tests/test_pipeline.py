import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from pipeline.orchestrator import run_pipeline_for_user

def test_priya_pipeline_counts():
    """Verify Nurse Priya (VIEWER, L10, Ortho Ward) candidate set is ~15 nodes."""
    res = run_pipeline_for_user("U-PRIYA", enable_zone2=True)
    
    assert res["user"] == "U-PRIYA"
    assert res["role"] == "VIEWER"
    
    # Check expected final candidate set count (~15)
    candidates = res["candidate_set"]
    assert len(candidates) >= 13 and len(candidates) <= 17, f"Priya candidate count got {len(candidates)}, expected ~15"
    
    # Check silent exclusion: ZERO cardiology / paediatrics / admin nodes
    candidate_depts = {c["department"] for c in candidates if c["department"]}
    assert "cardiology" not in candidate_depts
    assert "paediatrics" not in candidate_depts
    
    # Check zero MNPI nodes (Priya has no clearance)
    for c in candidates:
        tags = c.get("compliance_tags", [])
        assert "MNPI" not in tags
        assert "CONFIDENTIAL" not in tags

def test_vikram_pipeline_counts():
    """Verify Dr. Vikram (HOD, L4, Ortho Dept) candidate set count (21 nodes with pure clearance array)."""
    res = run_pipeline_for_user("U-VIKRAM", enable_zone2=True)
    
    candidates = res["candidate_set"]
    assert len(candidates) >= 19 and len(candidates) <= 25, f"Vikram candidate count got {len(candidates)}, expected ~21"
    
    # Pure data-driven Check 2: Vikram has compliance_clearance = [], so N-O11 (MNPI) and N-O12 (MNPI+CONFIDENTIAL) are excluded
    c_ids = [c["id"] for c in candidates]
    assert "N-O11" not in c_ids
    assert "N-O12" not in c_ids

def test_suresh_pipeline_counts():
    """Verify Admin Suresh (ADMIN, L1, Full Hospital) candidate set is ~40 nodes."""
    res = run_pipeline_for_user("U-SURESH", enable_zone2=True)
    
    candidates = res["candidate_set"]
    assert len(candidates) >= 36 and len(candidates) <= 44, f"Suresh candidate count got {len(candidates)}, expected ~40"
