from typing import Dict, Any, Optional

try:
    from database import db
except ImportError:
    from backend.database import db

def resolve_entry_point(user: Dict[str, Any]) -> Dict[str, Any]:
    """
    Maps user department and ceiling level to their starting leaf node in the hierarchy DAG.
    Finds the hierarchy level matching user department with level_number <= user.ceiling_level.
    """
    department = user.get("department", "").lower()
    ceiling_level = user.get("ceiling_level", 15)
    org_id = user.get("org_id", "supra")
    
    all_levels = db.get_all_hierarchy_levels(org_id)
    
    # Filter levels matching department
    dept_levels = [hl for hl in all_levels if hl.get("department") and hl["department"].lower() == department]
    
    if dept_levels:
        # Find level closest to ceiling_level (prefer level_number <= ceiling_level, highest level_number)
        valid_dept_levels = [hl for hl in dept_levels if hl["level_number"] <= ceiling_level]
        if valid_dept_levels:
            # Sort by level_number DESC (deepest level allowed by ceiling)
            valid_dept_levels.sort(key=lambda x: x["level_number"], reverse=True)
            return valid_dept_levels[0]
        else:
            # Sort by level_number ASC (shallowest level)
            dept_levels.sort(key=lambda x: x["level_number"])
            return dept_levels[0]
            
    # If no department level matched (cross-department / unknown department e.g. pharmacy, audit, quality)
    # Find root or division level matching ceiling_level
    root_levels = [hl for hl in all_levels if hl.get("department") is None]
    valid_root_levels = [hl for hl in root_levels if hl["level_number"] <= ceiling_level]
    if valid_root_levels:
        valid_root_levels.sort(key=lambda x: x["level_number"], reverse=True)
        return valid_root_levels[0]
        
    return {"id": "HL-01", "level_number": 1, "level_name": "Hospital", "parent_ids": []}
