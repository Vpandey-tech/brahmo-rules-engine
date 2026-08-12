# BRAHMO Rules Engine — Technical Architecture & Design Rationale

## System Overview

The **BRAHMO Rules Engine (Layer 2)** is a deterministic, zero-LLM permission-filtering system for hospital knowledge graphs. It takes a user identity (role, ceiling level, department, compliance clearances) and a 50-node hospital knowledge Directed Acyclic Graph (DAG), traversing and filtering it to a precise candidate set (~15-40 nodes) in under 100ms.

---

## 1. BFS Traversal Strategy & Graph Reachability

### Upward Traversal Model
- **Leaf-to-Root Walk**: Instead of searching top-down from the hospital root (which would touch all nodes), BFS starts at the user's department entry point (e.g. `HL-10-ORTHO-W` for Nurse Priya) and walks **UPWARD** through `parent_ids` edges to the root (`HL-01`).
- **Department Subgraph Containment**: Descendant and sibling sub-branches under visited department levels (e.g. TKR unit `HL-08-ORTHO-TKR`, Patient Rajan `HL-12-RAJAN`) are included, while cross-department branches (Cardiology, Medicine, Paediatrics) remain unvisited and untouched.
- **Queue + Visited Set**: A FIFO queue tracks levels to explore, while a hash set (`visited_levels`) tracks already processed nodes.

### Multi-Parent Node Tie-Breaking Decision
- **Problem**: Certain knowledge nodes belong to multiple departments (e.g. `HL-08-POST-TKR` belongs to both `HL-05-ORTHO` and `HL-05-SURG` with `parent_ids = ["HL-05-ORTHO", "HL-05-SURG"]`).
- **Architectural Decision**: When a node is reachable via multiple paths, it is **visited exactly once** via the `visited` set. Its distance from the entry point is assigned as `min(distance_path_A, distance_path_B)` (closest path distance).
- **Permission Ceiling Rule**: The user's compiled permission map applies uniformly across all reachable nodes. Security filtering operates strictly on the node's `hierarchy_level` number and compliance tags, avoiding ambiguous per-path security overrides.

### Cycle Protection
- The knowledge graph is theoretically a Directed Acyclic Graph (DAG). However, to protect against accidental cycle insertion in production data, the `visited_levels` set guarantees that any cyclic parent pointer (`A -> B -> C -> A`) terminates immediately without infinite looping.

---

## 2. Five-Check Sequential Filter Rationale

The 5 checks run in **STRICT SEQUENTIAL ORDER**. Output of Check N becomes input of Check N+1:

```
[ BFS Reach + Zone 2 Global Injection (~30 nodes) ]
                        │
                        ▼
           [ Check 1: ISOLATION ]          (org_id = user.org_id)
                        │
                        ▼
           [ Check 2: COMPLIANCE ]         (NOT (compliance_tags && user.blocked_tags))
                        │
                        ▼
           [ Check 3: PERMISSION ]         (hierarchy_level >= ceiling_level)
                        │
                        ▼
           [ Check 4: TEMPORAL ]           (status != SUPERSEDED & valid_until > NOW)
                        │
                        ▼
           [ Check 5: DERIVABILITY ]       (derivability_score < 0.7)
                        │
                        ▼
           [ Candidate Set Output (~15-40 nodes) ]
```

### Why Sequential, Not Parallel?
1. **Security Sieve Hierarchy**: Check 1 (Isolation) and Check 2 (Compliance) enforce multi-tenant and regulatory boundaries (MNPI/PHI). An unauthorized node must be dropped **before** permission level evaluation.
2. **GAP 5 Avoidance**: If checks were evaluated in parallel, restricted data fields could cross memory boundaries during evaluation.
3. **Performance Optimization**: Early exit filtering reduces the array size for downstream evaluations (e.g. Check 5 derivability floating-point comparisons only execute on the surviving ~20 nodes rather than all 50).

---

## 3. Database Pushdown & Security Model (GAP 5 Avoidance)

### Tradeoff: SQL WHERE Clauses vs Application-Level Filtering
- **Application-Level Filtering (Anti-Pattern)**: Fetching all 500+ hospital nodes across the network into application Python memory, then filtering with `if node.org == user.org` in Python code.
  - **Security Violation (GAP 5)**: Restricted data (e.g. HOD salary restructuring, MNPI vendor negotiations) crossed the database network interface *before* authorization ran.
- **SQL / RLS Database Pushdown (BRAHMO Standard)**: Checks 1–4 execute as SQL `WHERE` clauses or Supabase Row-Level Security (RLS) policies at query time inside the database engine.
  - Restricted data is filtered at the storage engine layer and **NEVER leaves the database**.

---

## 4. Scalability at 15,000 Nodes (Production Evaluation Answer)

> **Evaluator Question**: "This hospital graph has 50 nodes. A hospital chain has 15,000 nodes across 12 hospitals. What changes in your pipeline?"

### Production Defense:
1. **BFS Cost is Subgraph-Bounded, Not Total-Graph-Bounded**:
   Nurse Priya's upward traversal from Ortho Ward touches ~30 reachable nodes whether the database contains 50 nodes or 15,000 nodes. Her traversal path terminates at the hospital root (`HL-01`) in < 5 steps. Total graph size has zero impact on BFS traversal time.
2. **Database Pushdown Scales with B-Tree & GIN Indexes**:
   Checks 1-4 execute as indexed SQL queries:
   - `idx_nodes_org` on `org_id` (B-Tree)
   - `idx_nodes_status` on `status` (B-Tree)
   - `idx_nodes_compliance` using GIN index on `compliance_tags`
   - `idx_hierarchy_parent` using GIN index on `parent_ids`
   Query latency scales logarithmically `O(log N)` rather than linearly `O(N)`.
3. **Derivability is Pre-Computed Batch Output**:
   Derivability scores (0.0 to 1.0) are calculated offline during node ingestion via embedding distance / keyword heuristics, stored as a column on `knowledge_nodes`. Query time is an $O(1)$ floating point comparison (`derivability_score < 0.7`).
4. **Sub-100ms Guarantee**:
   Because traversal is bounded and filtering is indexed SQL pushdown, execution latency stays under **100ms** at 15,000 nodes.

---

## 5. Innovation: Derivability Scoring Heuristic Design

### Problem
Excluding generic medical knowledge ("Paracetamol is an analgesic", "What is a TKR") to avoid wasting prompt token budget, while preserving organization-specific protocols ("Supra Ortho uses Paracetamol 650mg QDS as first-line post-TKR pain").

### Zero-LLM Derivability Approach
1. **Pre-Computed Lexical & Entropy Density**:
   - Compare node content against Wikipedia / standard PubMed N-gram frequencies.
   - Nodes containing high generic term density receive a score near `1.0` (e.g. `N-D01` = 0.92, `N-D03` = 0.98).
2. **Organization Entity Density Bonus**:
   - Presence of custom organization entities (`Supra`, `Dr. Vikram`, `Rajan`, specific dose/brand combinations) lowers the derivability score (e.g. `N-O02` = 0.08), ensuring org-specific protocols survive Check 5.
