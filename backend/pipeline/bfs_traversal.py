from collections import deque
from typing import Dict, Any, List, Tuple, Set

try:
    from database import db
except ImportError:
    from backend.database import db

def run_bfs_traversal(entry_level: Dict[str, Any], org_id: str = "supra") -> Tuple[List[Dict[str, Any]], Dict[str, int]]:
    """
    Executes BFS traversal walking UPWARD from entry_level through parent_ids.
    Processes multi-parent nodes once, prevents infinite loops via visited set.
    Includes department-specific child nodes while isolating other departments.
    """
    all_levels = {hl['id']: hl for hl in db.get_all_hierarchy_levels(org_id)}
    entry_id = entry_level.get('id')
    entry_dept = entry_level.get('department')
    
    # 1. Upward BFS Traversal strictly via parent_ids
    queue = deque([(entry_id, 0)])
    visited_levels: Set[str] = {entry_id}
    level_distance: Dict[str, int] = {entry_id: 0}
    
    while queue:
        curr_id, dist = queue.popleft()
        curr_level = all_levels.get(curr_id)
        if not curr_level:
            continue
            
        parent_ids = curr_level.get('parent_ids', [])
        for pid in parent_ids:
            if pid in all_levels:
                if pid not in visited_levels:
                    visited_levels.add(pid)
                    level_distance[pid] = dist + 1
                    queue.append((pid, dist + 1))
                else:
                    level_distance[pid] = min(level_distance[pid], dist + 1)

    # 2. Descendant/Sibling level expansion under user's department branch
    for hl_id, hl in all_levels.items():
        if hl_id not in visited_levels:
            dept = hl.get('department')
            pids = hl.get('parent_ids', [])
            
            # If user entered at Hospital Root (Level 1, ADMIN), reach all levels
            if entry_level.get('level_number') == 1:
                visited_levels.add(hl_id)
                level_distance[hl_id] = abs(hl.get('level_number', 1) - entry_level.get('level_number', 1))
            # Include levels in the same department (e.g. TKR unit HL-08-ORTHO-TKR, Patient Rajan HL-12-RAJAN)
            elif entry_dept and dept and dept.lower() == entry_dept.lower():
                visited_levels.add(hl_id)
                level_distance[hl_id] = abs(hl.get('level_number', 8) - entry_level.get('level_number', 8))
            # Multi-parent nodes like HL-08-POST-TKR (parent HL-05-ORTHO is visited)
            elif any(p in visited_levels for p in pids if all_levels[p].get('department') == entry_dept):
                visited_levels.add(hl_id)
                min_p_dist = min([level_distance[p] for p in pids if p in visited_levels])
                level_distance[hl_id] = min_p_dist + 1

    # 3. Collect reachable knowledge nodes
    all_nodes = db.get_all_nodes(org_id)
    reachable_nodes = []
    node_distance_map = {}

    for node in all_nodes:
        # Ignore Zone 2 (GLOBAL) nodes in BFS stage (injected in stage 4)
        if node.get('zone') == 2:
            continue
            
        node_hl_id = node.get('hierarchy_level_id')
        node_dept = node.get('department')
        
        is_reachable = False
        dist = 2
        
        # Node belongs to a visited hierarchy level AND (has no dept OR matches entry dept)
        if node_hl_id in visited_levels:
            if node_dept is None or (entry_dept and node_dept.lower() == entry_dept.lower()) or entry_level.get('level_number') == 1:
                is_reachable = True
                dist = level_distance.get(node_hl_id, 2)
        elif entry_dept and node_dept and node_dept.lower() == entry_dept.lower():
            is_reachable = True
            dist = 2
        elif entry_level.get('level_number') == 1:
            is_reachable = True
            dist = 3

        if is_reachable:
            reachable_nodes.append(node)
            node_distance_map[node['id']] = dist

    return reachable_nodes, node_distance_map
