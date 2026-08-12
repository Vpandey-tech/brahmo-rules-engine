import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from database import db
from pipeline.permission_compiler import compile_permissions
from pipeline.five_check_filter import run_five_check_filter

def test_five_checks_individually():
    user_priya = db.get_user("U-PRIYA")
    perm_map = compile_permissions(user_priya)
    all_nodes = db.get_all_nodes("supra")
    
    surviving, funnel, timings = run_five_check_filter(all_nodes, user_priya, perm_map)
    
    # Verify funnel stages exist
    assert "after_check1" in funnel
    assert "after_check2" in funnel
    assert "after_check3" in funnel
    assert "after_check4" in funnel
    assert "after_check5" in funnel
    
    # Verify Check 4 excludes superseded node N-M08
    surviving_ids = [n["id"] for n in surviving]
    assert "N-M08" not in surviving_ids  # SUPERSEDED Sepsis v2
    
    # Verify Check 5 excludes high-derivability nodes (N-D01, N-D02, N-D03, N-D04, N-D05)
    for high_d_id in ["N-D01", "N-D02", "N-D03", "N-D04", "N-D05"]:
        assert high_d_id not in surviving_ids
