import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from database import db
from pipeline.orchestrator import run_pipeline_for_user

def test_unseen_user_dynamic_handling():
    """
    Critical Requirement: Verify system handles an unseen/unknown user profile
    added dynamically to database with ZERO code changes.
    """
    # Create an 8th novel user profile
    new_user_data = {
        "id": "U-PHARMA-TEST",
        "org_id": "supra",
        "name": "Unseen Pharmacist Maya",
        "role": "VIEWER",
        "department": "pharmacy",
        "ceiling_level": 12,
        "write_ceiling": None,
        "compliance_clearance": []
    }
    
    db.add_user(new_user_data)
    
    # Run pipeline for newly added user
    res = run_pipeline_for_user("U-PHARMA-TEST", enable_zone2=True)
    
    assert res["user"] == "U-PHARMA-TEST"
    assert res["user_name"] == "Unseen Pharmacist Maya"
    assert "candidate_set" in res
    assert len(res["candidate_set"]) > 0
    
    # Verify timing breakdown is computed dynamically
    assert res["pipeline_timing"]["total_ms"] > 0
