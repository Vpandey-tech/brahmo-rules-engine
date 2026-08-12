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
        # --- REAL SUPABASE / POSTGREST PUSHDOWN PATH ---
        sb = db.supabase_client

        # --- CHECK 1: ISOLATION ---
        t0 = time.perf_counter()
        print(f"[SUPABASE FIVE_CHECK 1] Filtering {len(input_node_ids)} nodes for org_id='{user_org}'")
        res1 = sb.table('knowledge_nodes').select('*').in_('id', input_node_ids).eq('org_id', user_org).execute()
        c1_nodes = []
        for r in res1.data:
            d = dict(r)
            d['compliance_tags'] = _parse_tags(d.get('compliance_tags'))
            c1_nodes.append(d)
            
        timing_ms["check1_isolation_ms"] = round((time.perf_counter() - t0) * 1000, 3)
        funnel_counts["after_check1"] = len(c1_nodes)
        c1_node_ids = [n['id'] for n in c1_nodes]

        # --- CHECK 2: COMPLIANCE (PostgREST array overlap filter) ---
        t0 = time.perf_counter()
        user_clearance = set(user.get("compliance_clearance", []))
        all_possible_tags = {"MNPI", "PHI", "CONFIDENTIAL"}
        blocked_tags = list(all_possible_tags - user_clearance)

        if not c1_node_ids:
            c2_nodes = []
        elif blocked_tags:
            print(f"[SUPABASE FIVE_CHECK 2] Filtering {len(c1_node_ids)} nodes excluding tags {blocked_tags}")
            res2 = sb.table('knowledge_nodes').select('*').in_('id', c1_node_ids).not_.ov('compliance_tags', blocked_tags).execute()
            c2_nodes = []
            for r in res2.data:
                d = dict(r)
                d['compliance_tags'] = _parse_tags(d.get('compliance_tags'))
                c2_nodes.append(d)
        else:
            c2_nodes = c1_nodes

        timing_ms["check2_compliance_ms"] = round((time.perf_counter() - t0) * 1000, 3)
        funnel_counts["after_check2"] = len(c2_nodes)
        c2_node_ids = [n['id'] for n in c2_nodes]

        # --- CHECK 3: PERMISSION (PostgREST level & zone query) ---
        t0 = time.perf_counter()
        allowed_levels = [lvl for lvl, p in permission_map.items() if p.get("can_read")]
        
        if not c2_node_ids:
            c3_nodes = []
        else:
            hl_res = sb.table('hierarchy_levels').select('id').eq('org_id', user_org).in_('level_number', allowed_levels).execute()
            allowed_hl_ids = [r['id'] for r in hl_res.data]

            print(f"[SUPABASE FIVE_CHECK 3] Filtering {len(c2_node_ids)} nodes for {len(allowed_hl_ids)} allowed HL IDs")
            if allowed_hl_ids:
                hl_list_str = ','.join(allowed_hl_ids)
                query_str = f"zone.eq.2,hierarchy_level_id.in.({hl_list_str})"
                res3 = sb.table('knowledge_nodes').select('*').in_('id', c2_node_ids).or_(query_str).execute()
            else:
                res3 = sb.table('knowledge_nodes').select('*').in_('id', c2_node_ids).eq('zone', 2).execute()
            
            c3_nodes = []
            for r in res3.data:
                d = dict(r)
                d['compliance_tags'] = _parse_tags(d.get('compliance_tags'))
                c3_nodes.append(d)

        timing_ms["check3_permission_ms"] = round((time.perf_counter() - t0) * 1000, 3)
        funnel_counts["after_check3"] = len(c3_nodes)
        c3_node_ids = [n['id'] for n in c3_nodes]

        # --- CHECK 4: TEMPORAL (PostgREST status & date query) ---
        t0 = time.perf_counter()
        from datetime import datetime
        now_iso = datetime.utcnow().isoformat()
        
        if not c3_node_ids:
            c4_nodes = []
        else:
            print(f"[SUPABASE FIVE_CHECK 4] Filtering {len(c3_node_ids)} nodes")
            res4 = sb.table('knowledge_nodes').select('*').in_('id', c3_node_ids).not_.in_('status', ['SUPERSEDED', 'EXPIRED', 'LEGAL_HOLD', 'DRAFT', 'ARCHIVED', 'SUSPENDED', 'RETIRED']).or_(f"valid_until.is.null,valid_until.gt.{now_iso}").execute()
            c4_nodes = []
            for r in res4.data:
                d = dict(r)
                d['compliance_tags'] = _parse_tags(d.get('compliance_tags'))
                c4_nodes.append(d)

        timing_ms["check4_temporal_ms"] = round((time.perf_counter() - t0) * 1000, 3)
        funnel_counts["after_check4"] = len(c4_nodes)
        c4_node_ids = [n['id'] for n in c4_nodes]

        # --- CHECK 5: DERIVABILITY (PostgREST derivability_score query) ---
        t0 = time.perf_counter()
        if not c4_node_ids:
            c5_nodes = []
        else:
            print(f"[SUPABASE FIVE_CHECK 5] Filtering {len(c4_node_ids)} nodes")
            res5 = sb.table('knowledge_nodes').select('*').in_('id', c4_node_ids).lt('derivability_score', derivability_threshold).execute()
            c5_nodes = []
            for r in res5.data:
                d = dict(r)
                d['compliance_tags'] = _parse_tags(d.get('compliance_tags'))
                c5_nodes.append(d)

        timing_ms["check5_derivability_ms"] = round((time.perf_counter() - t0) * 1000, 3)
        funnel_counts["after_check5"] = len(c5_nodes)

    else:
        # --- SQLITE FALLBACK PATH ---
        conn = db.conn
        cursor = conn.cursor()

        # --- CHECK 1: ISOLATION ---
        t0 = time.perf_counter()
        placeholders = ','.join(['?'] * len(input_node_ids))
        sql_c1 = f"SELECT * FROM knowledge_nodes WHERE id IN ({placeholders}) AND org_id = ?"
        cursor.execute(sql_c1, input_node_ids + [user_org])
        c1_rows = cursor.fetchall()
        c1_nodes = []
        for r in c1_rows:
            d = dict(r)
            d['compliance_tags'] = _parse_tags(d.get('compliance_tags'))
            c1_nodes.append(d)
            
        timing_ms["check1_isolation_ms"] = round((time.perf_counter() - t0) * 1000, 3)
        funnel_counts["after_check1"] = len(c1_nodes)
        c1_node_ids = [n['id'] for n in c1_nodes]

        # --- CHECK 2: COMPLIANCE ---
        t0 = time.perf_counter()
        user_clearance = set(user.get("compliance_clearance", []))
        all_possible_tags = {"MNPI", "PHI", "CONFIDENTIAL"}
        blocked_tags = list(all_possible_tags - user_clearance)

        if not c1_node_ids:
            c2_nodes = []
        elif blocked_tags:
            placeholders_c1 = ','.join(['?'] * len(c1_node_ids))
            placeholders_blocked = ','.join(['?'] * len(blocked_tags))
            sql_c2 = f"""
                SELECT * FROM knowledge_nodes 
                WHERE id IN ({placeholders_c1}) 
                AND NOT EXISTS (
                    SELECT 1 FROM json_each(compliance_tags) WHERE value IN ({placeholders_blocked})
                )
            """
            cursor.execute(sql_c2, c1_node_ids + blocked_tags)
            c2_rows = cursor.fetchall()
            c2_nodes = []
            for r in c2_rows:
                d = dict(r)
                d['compliance_tags'] = _parse_tags(d.get('compliance_tags'))
                c2_nodes.append(d)
        else:
            c2_nodes = c1_nodes

        timing_ms["check2_compliance_ms"] = round((time.perf_counter() - t0) * 1000, 3)
        funnel_counts["after_check2"] = len(c2_nodes)
        c2_node_ids = [n['id'] for n in c2_nodes]

        # --- CHECK 3: PERMISSION ---
        t0 = time.perf_counter()
        allowed_levels = [lvl for lvl, p in permission_map.items() if p.get("can_read")]
        
        if not c2_node_ids:
            c3_nodes = []
        else:
            placeholders_lvl = ','.join(['?'] * len(allowed_levels))
            sql_hl = f"SELECT id FROM hierarchy_levels WHERE org_id = ? AND level_number IN ({placeholders_lvl})"
            cursor.execute(sql_hl, [user_org] + allowed_levels)
            allowed_hl_ids = [r[0] for r in cursor.fetchall()]

            placeholders_c2 = ','.join(['?'] * len(c2_node_ids))
            placeholders_hl_ids = ','.join(['?'] * len(allowed_hl_ids)) if allowed_hl_ids else "''"
            
            sql_c3 = f"""
                SELECT * FROM knowledge_nodes 
                WHERE id IN ({placeholders_c2})
                AND (
                    zone = 2 
                    OR hierarchy_level_id IN ({placeholders_hl_ids})
                )
            """
            cursor.execute(sql_c3, c2_node_ids + allowed_hl_ids if allowed_hl_ids else c2_node_ids)
            c3_rows = cursor.fetchall()
            c3_nodes = []
            for r in c3_rows:
                d = dict(r)
                d['compliance_tags'] = _parse_tags(d.get('compliance_tags'))
                c3_nodes.append(d)

        timing_ms["check3_permission_ms"] = round((time.perf_counter() - t0) * 1000, 3)
        funnel_counts["after_check3"] = len(c3_nodes)
        c3_node_ids = [n['id'] for n in c3_nodes]

        # --- CHECK 4: TEMPORAL ---
        t0 = time.perf_counter()
        from datetime import datetime
        now_iso = datetime.utcnow().isoformat()
        
        if not c3_node_ids:
            c4_nodes = []
        else:
            placeholders_c3 = ','.join(['?'] * len(c3_node_ids))
            sql_c4 = f"""
                SELECT * FROM knowledge_nodes 
                WHERE id IN ({placeholders_c3})
                AND status NOT IN ('SUPERSEDED', 'EXPIRED', 'LEGAL_HOLD', 'DRAFT', 'ARCHIVED', 'SUSPENDED', 'RETIRED')
                AND (valid_until IS NULL OR valid_until > ?)
            """
            cursor.execute(sql_c4, c3_node_ids + [now_iso])
            c4_rows = cursor.fetchall()
            c4_nodes = []
            for r in c4_rows:
                d = dict(r)
                d['compliance_tags'] = _parse_tags(d.get('compliance_tags'))
                c4_nodes.append(d)

        timing_ms["check4_temporal_ms"] = round((time.perf_counter() - t0) * 1000, 3)
        funnel_counts["after_check4"] = len(c4_nodes)
        c4_node_ids = [n['id'] for n in c4_nodes]

        # --- CHECK 5: DERIVABILITY ---
        t0 = time.perf_counter()
        if not c4_node_ids:
            c5_nodes = []
        else:
            placeholders_c4 = ','.join(['?'] * len(c4_node_ids))
            sql_c5 = f"""
                SELECT * FROM knowledge_nodes 
                WHERE id IN ({placeholders_c4})
                AND derivability_score < ?
            """
            cursor.execute(sql_c5, c4_node_ids + [derivability_threshold])
            c5_rows = cursor.fetchall()
            c5_nodes = []
            for r in c5_rows:
                d = dict(r)
                d['compliance_tags'] = _parse_tags(d.get('compliance_tags'))
                c5_nodes.append(d)

        timing_ms["check5_derivability_ms"] = round((time.perf_counter() - t0) * 1000, 3)
        funnel_counts["after_check5"] = len(c5_nodes)

    # Preserve distance_from_entry and zone annotation from BFS input nodes
    dist_map = {n['id']: n.get('distance_from_entry', 0) for n in nodes}
    for n in c5_nodes:
        if n['id'] in dist_map:
            n['distance_from_entry'] = dist_map[n['id']]

    return c5_nodes, funnel_counts, timing_ms

