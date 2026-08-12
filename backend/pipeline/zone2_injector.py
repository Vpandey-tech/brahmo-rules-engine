from typing import List, Dict, Any, Tuple

try:
    from database import db
except ImportError:
    from backend.database import db

def inject_zone2_nodes(
    reachable_nodes: List[Dict[str, Any]], 
    distance_map: Dict[str, int], 
    org_id: str = "supra"
) -> Tuple[List[Dict[str, Any]], Dict[str, int]]:
    """
    Injects all nodes with zone = 2 (GLOBAL) into the set of reachable nodes.
    Zone 2 nodes bypass BFS reachability but MUST pass all 5 checks.
    """
    zone2_nodes = db.get_zone2_nodes(org_id)
    existing_ids = {node['id'] for node in reachable_nodes}
    
    combined_nodes = list(reachable_nodes)
    updated_distance_map = dict(distance_map)
    
    # Calculate max distance currently in BFS map for default assignment
    max_dist = max(distance_map.values()) if distance_map else 3

    for z_node in zone2_nodes:
        if z_node['id'] not in existing_ids:
            combined_nodes.append(z_node)
            # Assign distance 4 or max_dist for Zone 2 global rules (maps to CONSTRAINT_ONLY / COMPRESSED hint)
            updated_distance_map[z_node['id']] = 4
            existing_ids.add(z_node['id'])

    return combined_nodes, updated_distance_map
