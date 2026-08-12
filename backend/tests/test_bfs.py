import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from database import db
from pipeline.entry_point_resolver import resolve_entry_point
from pipeline.bfs_traversal import run_bfs_traversal

def test_bfs_priya_ortho():
    user_priya = db.get_user("U-PRIYA")
    assert user_priya is not None
    
    entry_level = resolve_entry_point(user_priya)
    assert entry_level["id"] == "HL-10-ORTHO-W"
    
    reachable_nodes, dist_map = run_bfs_traversal(entry_level, "supra")
    
    # Priya's reachable nodes should be ~20 nodes (Ortho nodes, Ortho Ward, TKR, Patient Rajan)
    assert len(reachable_nodes) >= 18 and len(reachable_nodes) <= 22
    
    # Check that Cardiology and Medicine nodes are NOT in Priya's BFS reach
    dept_set = {n.get("department") for n in reachable_nodes if n.get("department")}
    assert "cardiology" not in dept_set
    assert "paediatrics" not in dept_set

def test_multi_parent_node_visited_once():
    user_priya = db.get_user("U-PRIYA")
    entry_level = resolve_entry_point(user_priya)
    reachable_nodes, dist_map = run_bfs_traversal(entry_level, "supra")
    
    # Post-TKR node (N-O09) is multi-parent (Ortho + Surgery)
    post_tkr = [n for n in reachable_nodes if n["id"] == "N-O09"]
    assert len(post_tkr) == 1
    assert "N-O09" in dist_map
