import time
from typing import Dict, Any, Optional

try:
    from database import db
except ImportError:
    from backend.database import db

from .permission_compiler import compile_permissions
from .entry_point_resolver import resolve_entry_point
from .bfs_traversal import run_bfs_traversal
from .zone2_injector import inject_zone2_nodes
from .five_check_filter import run_five_check_filter
from .candidate_assembler import assemble_candidate_set

def run_pipeline_for_user(user_id: str, enable_zone2: bool = True) -> Dict[str, Any]:
    """
    Executes the 6-stage BRAHMO Rules Engine pipeline for the given user ID:
      1. Permission Compiler
      2. Entry Point Resolver
      3. BFS Traversal
      4. Zone 2 Injection (optional toggle for demo)
      5. Five-Check Sequential Filter
      6. Candidate Set Assembler
    """
    user = db.get_user(user_id)
    if not user:
        raise ValueError(f"User '{user_id}' not found in database.")

    total_nodes_in_db = len(db.get_all_nodes(user.get("org_id", "supra")))
    timing_dict = {}

    # Stage 1: Permission Compiler
    t0 = time.perf_counter()
    permission_map = compile_permissions(user)
    timing_dict["permission_compile_ms"] = round((time.perf_counter() - t0) * 1000, 3)

    # Stage 2: Entry Point Resolver
    t0 = time.perf_counter()
    entry_level = resolve_entry_point(user)
    _entry_resolver_ms = round((time.perf_counter() - t0) * 1000, 3)

    # Stage 3: BFS Traversal
    t0 = time.perf_counter()
    reachable_nodes, distance_map = run_bfs_traversal(entry_level, user.get("org_id", "supra"))
    timing_dict["bfs_ms"] = round((time.perf_counter() - t0) * 1000, 3)
    after_bfs_count = len(reachable_nodes)

    # Stage 4: Zone 2 Injector
    t0 = time.perf_counter()
    if enable_zone2:
        combined_nodes, updated_dist_map = inject_zone2_nodes(
            reachable_nodes, distance_map, user.get("org_id", "supra")
        )
    else:
        combined_nodes = reachable_nodes
        updated_dist_map = distance_map
    timing_dict["zone2_inject_ms"] = round((time.perf_counter() - t0) * 1000, 3)
    after_zone2_count = len(combined_nodes)

    # Stage 5: Five-Check Filter
    surviving_nodes, check_funnel, check_timings = run_five_check_filter(
        combined_nodes, user, permission_map, derivability_threshold=0.7
    )
    timing_dict.update(check_timings)

    # Construct Complete Funnel Counts
    funnel_counts = {
        "total_nodes": total_nodes_in_db,
        "after_bfs": after_bfs_count,
        "after_zone2": after_zone2_count,
        "after_check1": check_funnel.get("after_check1", after_zone2_count),
        "after_check2": check_funnel.get("after_check2", after_zone2_count),
        "after_check3": check_funnel.get("after_check3", after_zone2_count),
        "after_check4": check_funnel.get("after_check4", after_zone2_count),
        "after_check5": check_funnel.get("after_check5", len(surviving_nodes)),
    }

    # Stage 6: Candidate Set Assembler
    response = assemble_candidate_set(
        surviving_nodes,
        updated_dist_map,
        user,
        entry_level.get("id", "HL-01"),
        timing_dict,
        funnel_counts
    )

    return response
