from typing import List, Dict, Any

try:
    from database import db
except ImportError:
    from backend.database import db

def assemble_candidate_set(
    surviving_nodes: List[Dict[str, Any]], 
    distance_map: Dict[str, int], 
    user: Dict[str, Any],
    entry_point_id: str,
    timing_dict: Dict[str, float],
    funnel_counts: Dict[str, int]
) -> Dict[str, Any]:
    """
    Annotates surviving nodes with hierarchy_level, distance_from_entry, and compression_hint,
    and formats the final output JSON matching the candidate set specification.
    """
    all_levels_map = {}
    for hl in db.get_all_hierarchy_levels(user.get('org_id', 'supra')):
        all_levels_map[hl['id']] = hl['level_number']

    annotated_nodes = []
    
    for n in surviving_nodes:
        n_id = n['id']
        dist = distance_map.get(n_id, 2)
        hl_id = n.get('hierarchy_level_id')
        hl_num = all_levels_map.get(hl_id, 5)

        # Compression hint rules:
        # Distance 0-1 -> FULL
        # Distance 2 -> COMPRESSED
        # Distance 3+ -> CONSTRAINT_ONLY
        if dist <= 1:
            comp_hint = "FULL"
        elif dist == 2:
            comp_hint = "COMPRESSED"
        else:
            comp_hint = "CONSTRAINT_ONLY"

        annotated_node = {
            "id": n["id"],
            "org_id": n["org_id"],
            "hierarchy_level_id": n["hierarchy_level_id"],
            "hierarchy_level": hl_num,
            "type": n["type"],
            "title": n["title"],
            "content": n["content"],
            "importance": float(n["importance"]),
            "zone": int(n["zone"]),
            "status": n["status"],
            "derivability_score": float(n["derivability_score"]),
            "compliance_tags": n.get("compliance_tags", []),
            "valid_until": n.get("valid_until"),
            "superseded_by": n.get("superseded_by"),
            "department": n.get("department"),
            "distance_from_entry": dist,
            "compression_hint": comp_hint
        }
        annotated_nodes.append(annotated_node)

    # Calculate total ms
    total_ms = round(sum(timing_dict.values()), 2)
    timing_dict["total_ms"] = total_ms

    return {
        "user": user["id"],
        "user_name": user["name"],
        "role": user["role"],
        "ceiling_level": user["ceiling_level"],
        "entry_point": entry_point_id,
        "pipeline_timing": timing_dict,
        "funnel": funnel_counts,
        "candidate_set": annotated_nodes
    }
