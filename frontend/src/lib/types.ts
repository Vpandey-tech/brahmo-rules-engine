export interface User {
  id: string;
  org_id: string;
  name: string;
  role: 'ADMIN' | 'HOD' | 'EDITOR' | 'VIEWER' | 'QUALITY' | 'AUDITOR' | string;
  department: string;
  ceiling_level: number;
  write_ceiling?: number | null;
  compliance_clearance: string[];
  status?: string;
}

export interface AnnotatedCandidateNode {
  id: string;
  org_id: string;
  hierarchy_level_id: string;
  hierarchy_level: number;
  type: 'CONSTRAINT' | 'DECISION' | 'ANTI_PATTERN' | 'FACT';
  title: string;
  content: string;
  importance: number;
  zone: number;
  status: 'ACTIVE' | 'REVIEW_REQUIRED' | 'SUPERSEDED' | 'EXPIRED' | 'LEGAL_HOLD';
  derivability_score: number;
  compliance_tags: string[];
  valid_until?: string | null;
  superseded_by?: string | null;
  department?: string | null;
  distance_from_entry: number;
  compression_hint: 'FULL' | 'COMPRESSED' | 'CONSTRAINT_ONLY';
}

export interface PipelineTiming {
  permission_compile_ms: number;
  bfs_ms: number;
  zone2_inject_ms: number;
  check1_isolation_ms: number;
  check2_compliance_ms: number;
  check3_permission_ms: number;
  check4_temporal_ms: number;
  check5_derivability_ms: number;
  total_ms: number;
}

export interface FunnelCounts {
  total_nodes: number;
  after_bfs: number;
  after_zone2: number;
  after_check1: number;
  after_check2: number;
  after_check3: number;
  after_check4: number;
  after_check5: number;
}

export interface CandidateSetResponse {
  user: string;
  user_name: string;
  role: string;
  ceiling_level: number;
  entry_point: string;
  pipeline_timing: PipelineTiming;
  funnel: FunnelCounts;
  candidate_set: AnnotatedCandidateNode[];
  error?: string;
}

export interface HierarchyLevel {
  id: string;
  org_id: string;
  level_number: number;
  level_name: string;
  department?: string | null;
  parent_ids: string[];
  zone: number;
}
