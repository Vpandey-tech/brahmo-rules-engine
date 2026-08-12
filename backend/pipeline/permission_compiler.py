from typing import Dict, Any, List

def compile_permissions(user: Dict[str, Any]) -> Dict[int, Dict[str, bool]]:
    """
    Compiles the user's role, ceiling_level, write_ceiling, and clearance 
    into an O(1) lookup structure for all 15 hierarchy levels.
    
    Format:
    {
       1: {"can_read": True, "can_write": True},
       ...
       15: {"can_read": False, "can_write": False}
    }
    
    Rules:
    - VIEWER: can_read for levels >= ceiling_level, can_write: False
    - EDITOR: can_read for levels >= ceiling_level, can_write for levels >= write_ceiling
    - HOD: can_read ALL levels (1 to 15), can_write for levels >= ceiling_level
    - ADMIN: can_read ALL levels (1 to 15), can_write ALL levels (1 to 15)
    - QUALITY / AUDITOR / custom roles:
        - AUDITOR / QUALITY / custom: if ceiling_level is low (e.g. <=3), can_read levels >= ceiling_level or all if cleared.
        - Fallback dynamically reads based on ceiling_level.
    """
    role = user.get("role", "VIEWER").upper()
    ceiling_level = user.get("ceiling_level", 15)
    write_ceiling = user.get("write_ceiling")
    
    permission_map = {}
    
    for level in range(1, 16):
        can_read = False
        can_write = False
        
        if role == "ADMIN":
            can_read = True
            can_write = True
        elif role == "HOD":
            can_read = True  # HODs can read all levels within their department/division
            if ceiling_level is not None and level >= ceiling_level:
                can_write = True
        elif role == "EDITOR":
            if level >= ceiling_level:
                can_read = True
            if write_ceiling is not None and level >= write_ceiling:
                can_write = True
        elif role == "VIEWER":
            if level >= ceiling_level:
                can_read = True
            can_write = False
        elif role in ("QUALITY", "AUDITOR"):
            # Dynamic clearance based on ceiling_level
            if level >= ceiling_level:
                can_read = True
            if write_ceiling is not None and level >= write_ceiling:
                can_write = True
        else:
            # Fallback for unknown / custom role
            if level >= ceiling_level:
                can_read = True
            if write_ceiling is not None and level >= write_ceiling:
                can_write = True
                
        permission_map[level] = {
            "can_read": can_read,
            "can_write": can_write
        }
        
    return permission_map
