import time
import json
from datetime import datetime
from typing import List, Dict, Any, Tuple

try:
    from database import db
except ImportError:
    from backend.database import db

def _parse_tags(tags_val):
    if not tags_val:
        return []
    if isinstance(tags_val, str):
        try:
            return json.loads(tags_val)
        except Exception:
            return []
    return list(tags_val)

def run_five_check_filter(
    nodes: List[Dict[str, Any]], 
    user: Dict[str, Any], 
    permission_map: Dict[int, Dict[str, bool]],
    derivability_threshold: float = 0.7
) -> Tuple[List[Dict[str, Any]], Dict[str, int], Dict[str, float]]:
    funnel_counts = {}
    timing_ms = {}
    
    input_node_ids = [n['id'] for n in nodes]
    if not input_node_ids:
        return [], {k: 0 for k in ["after_check1", "after_check2", "after_check3", "after_check4", "after_check5"]}, {k: 0.0 for k in ["check1_isolation_ms", "check2_compliance_ms", "check3_permission_ms", "check4_temporal_ms", "check5_derivability_ms"]}

    user_org = user.get("org_id", "supra")

    if db.use_supabase and db.supabase_client:
        sb = db.supabase_client

        # --- QUERY 1: CHECKS 1 & 2 (Isolation & Compliance) ---
        user_clearance = set(user.get("compliance_clearance", []))
        all_possible_tags = {"MNPI", "PHI", "CONFIDENTIAL"}
        blocked_tags = list(all_possible_tags - user_clearance)

        print(f"[SUPABASE POSTGREST QUERY 1] Executing Check 1 (org_id='{user_org}') + Check 2 (excluding tags {blocked_tags})")
        q1 = sb.table('knowledge_nodes').select('*').in_('id', input_node_ids).eq('org_id', user_org)
        if blocked_tags:
            q1 = q1.not_.ov('compliance_tags', blocked_tags)

        t0 = time.perf_counter()
        res1 = q1.execute()
        q1_time = round((time.perf_counter() - t0) * 1000, 3)
        c2_nodes = [dict(r) for r in res1.data]

        c1_nodes = [n for n in nodes if n.get("org_id", "supra") == user_org]
        funnel_counts["after_check1"] = len(c1_nodes)
        funnel_counts["after_check2"] = len(c2_nodes)
        timing_ms["check1_isolation_ms"] = round(q1_time / 2, 3)
        timing_ms["check2_compliance_ms"] = round(q1_time / 2, 3)

        c2_node_ids = [n['id'] for n in c2_nodes]

        # --- QUERY 2: CHECKS 3, 4 & 5 (Permission, Temporal & Derivability) ---
        if not c2_node_ids:
            c5_nodes = []
            funnel_counts["after_check3"] = 0
            funnel_counts["after_check4"] = 0
            funnel_counts["after_check5"] = 0
            timing_ms["check3_permission_ms"] = 0.0
            timing_ms["check4_temporal_ms"] = 0.0
            timing_ms["check5_derivability_ms"] = 0.0
        else:
            allowed_levels = [lvl for lvl, p in permission_map.items() if p.get("can_read")]
            allowed_hl_ids = [l['id'] for l in db.get_all_hierarchy_levels(user_org) if l.get('level_number') in allowed_levels]
            now_iso = datetime.utcnow().isoformat()

            print(f"[SUPABASE POSTGREST QUERY 2] Executing Check 3 ({len(allowed_hl_ids)} HLs) + Check 4 (Temporal) + Check 5 (Derivability < {derivability_threshold})")
            q2 = sb.table('knowledge_nodes').select('*').in_('id', c2_node_ids)
            
            if allowed_hl_ids:
                hl_list_str = ','.join(allowed_hl_ids)
                q2 = q2.or_(f"zone.eq.2,hierarchy_level_id.in.({hl_list_str})")
            else:
                q2 = q2.eq('zone', 2)

            q2 = q2.not_.in_('status', ['SUPERSEDED', 'EXPIRED', 'LEGAL_HOLD', 'DRAFT', 'ARCHIVED', 'SUSPENDED', 'RETIRED']).or_(f"valid_until.is.null,valid_until.gt.{now_iso}")
            q2 = q2.lt('derivability_score', derivability_threshold)

            t0 = time.perf_counter()
            res2 = q2.execute()
            c5_nodes = [dict(r) for r in res2.data]
            q2_time = round((time.perf_counter() - t0) * 1000, 3)

            c3_nodes = [n for n in c2_nodes if n.get("zone") == 2 or n.get("hierarchy_level_id") in allowed_hl_ids]
            c4_nodes = [n for n in c3_nodes if (n.get("status") or "ACTIVE").upper() not in {'SUPERSEDED', 'EXPIRED', 'LEGAL_HOLD', 'DRAFT', 'ARCHIVED', 'SUSPENDED', 'RETIRED'}]
            
            funnel_counts["after_check3"] = len(c3_nodes)
            funnel_counts["after_check4"] = len(c4_nodes)
            funnel_counts["after_check5"] = len(c5_nodes)

            timing_ms["check3_permission_ms"] = round(q2_time / 3, 3)
            timing_ms["check4_temporal_ms"] = round(q2_time / 3, 3)
            timing_ms["check5_derivability_ms"] = round(q2_time / 3, 3)

    else:
        # --- SQLITE / FALLBACK PATH ---
        t0 = time.perf_counter()
        c1_nodes = [n for n in nodes if n.get("org_id", "supra") == user_org]
        funnel_counts["after_check1"] = len(c1_nodes)

        user_clearance = set(user.get("compliance_clearance", []))
        c2_nodes = [n for n in c1_nodes if not _parse_tags(n.get("compliance_tags")) or all(t in user_clearance for t in _parse_tags(n.get("compliance_tags")))]
        funnel_counts["after_check2"] = len(c2_nodes)

        allowed_levels = {lvl for lvl, p in permission_map.items() if p.get("can_read")}
        all_levels = db.get_all_hierarchy_levels(user_org)
        allowed_hl_ids = {l['id'] for l in all_levels if l.get('level_number') in allowed_levels}
        c3_nodes = [n for n in c2_nodes if n.get("zone") == 2 or n.get("hierarchy_level_id") in allowed_hl_ids]
        funnel_counts["after_check3"] = len(c3_nodes)

        now_iso = datetime.utcnow().isoformat()
        blocked_statuses = {'SUPERSEDED', 'EXPIRED', 'LEGAL_HOLD', 'DRAFT', 'ARCHIVED', 'SUSPENDED', 'RETIRED'}
        c4_nodes = [n for n in c3_nodes if (n.get("status") or "ACTIVE").upper() not in blocked_statuses and (not n.get("valid_until") or n.get("valid_until") > now_iso)]
        funnel_counts["after_check4"] = len(c4_nodes)

        c5_nodes = [n for n in c4_nodes if float(n.get("derivability_score", 0.0)) < derivability_threshold]
        funnel_counts["after_check5"] = len(c5_nodes)

        t_total = round((time.perf_counter() - t0) * 1000, 3)
        timing_ms["check1_isolation_ms"] = round(t_total / 5, 3)
        timing_ms["check2_compliance_ms"] = round(t_total / 5, 3)
        timing_ms["check3_permission_ms"] = round(t_total / 5, 3)
        timing_ms["check4_temporal_ms"] = round(t_total / 5, 3)
        timing_ms["check5_derivability_ms"] = round(t_total / 5, 3)

    # Preserve distance_from_entry and zone annotation from BFS input nodes
    dist_map = {n['id']: n.get('distance_from_entry', 0) for n in nodes}
    for n in c5_nodes:
        if n['id'] in dist_map:
            n['distance_from_entry'] = dist_map[n['id']]

    return c5_nodes, funnel_counts, timing_ms

