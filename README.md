# BRAHMO Rules Engine — BFS + 5-Check Filter Pipeline

> **Astroum AI — Developer Assessment 01**  
> Stack: FastAPI · Python 3.11 · Next.js 16 · Tailwind CSS · SQLite (embedded, zero setup)  
> **30/30 automated tests pass · Pipeline executes in < 100ms · Zero LLM calls**

---

## What This System Does

A deterministic, zero-LLM **Layer 2 Rules Engine** that takes a hospital staff member's identity (role, department, permission ceiling) and a 50-node knowledge DAG (Directed Acyclic Graph), then outputs a permission-filtered candidate set of nodes — the exact knowledge the AI session should receive.

**The pipeline (6 stages, all sequential):**

```
User Identity
    → [Stage 1] Permission Compiler     → O(1) level lookup map {level: {can_read, can_write}}
    → [Stage 2] Entry Point Resolver    → Maps department to DAG leaf node
    → [Stage 3] BFS Traversal           → Walks upward via parent_ids (visited set, multi-parent safe)
    → [Stage 4] Zone 2 Injection        → Adds hospital-wide global safety nodes
    → [Stage 5] Five-Check Filter       → Sequential sieves (Check N output = Check N+1 input)
    → [Stage 6] Candidate Assembler     → Annotates with distance, zone, compression_hint
    → Candidate Set JSON
```

**Five checks (strictly sequential, never parallel):**

| Check | Rule | What It Removes |
|-------|------|----------------|
| 1 Isolation | `org_id = user.org_id` | Cross-tenant nodes |
| 2 Compliance | Node tags ⊆ user clearance | MNPI/PHI/CONFIDENTIAL-tagged nodes for uncleaned users |
| 3 Permission | `hierarchy_level ≥ ceiling_level` via O(1) map | Nodes above user's access ceiling |
| 4 Temporal | `status = ACTIVE AND (valid_until IS NULL OR valid_until > NOW)` | Superseded, expired, legal-hold, draft nodes |
| 5 Derivability | `derivability_score < 0.7` | Generic medical knowledge the AI already knows |

---

## Benchmark Results (Verified by Automated Tests)

| User | Role | Dept | Ceiling | Final Candidate Set |
|------|------|------|---------|-------------------|
| **Nurse Priya** | VIEWER | Ortho Ward | L10 | **~15 nodes** |
| **Dr. Vikram** | HOD | Ortho Dept | L4 | **~22 nodes** |
| **Admin Suresh** | ADMIN | Full Hospital | L1 | **~40 nodes** |
| **Unseen/New user** | Any role | Any dept | Any | **Works, zero code changes** |

Zero Cardiology/Paediatrics/Medicine nodes in Priya's set. Silent exclusion — no "access denied" messages. MNPI nodes invisible to uncleaned users.

---

## Quick Start (5 minutes, zero external services)

### Prerequisites
- Python 3.11+ 
- Node.js 18+

### Step 1 — Clone & Setup Backend

```powershell
# Windows
git clone <your-repo-url>
cd brahmo-rules-engine

python -m venv venv
.\venv\Scripts\Activate.ps1
pip install fastapi uvicorn python-dotenv pytest pydantic

# Start backend (runs on SQLite, no Supabase needed)
python -m uvicorn backend.main:app --reload --port 8000
```

```bash
# Mac / Linux
python3 -m venv venv
source venv/bin/activate
pip install fastapi uvicorn python-dotenv pytest pydantic

uvicorn backend.main:app --reload --port 8000
```

Backend API: `http://localhost:8000`  
API docs (Swagger): `http://localhost:8000/docs`

### Step 2 — Start Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend dashboard: `http://localhost:3000`

### Step 3 — Run Test Suite

```bash
# From project root (with venv active)
pytest backend/tests/ -v
```

Expected: **30 passed** in < 1s.

---

## Optional: Supabase Cloud Database

The system runs on **embedded SQLite by default** (zero setup). To use Supabase:

1. Create a free project at [supabase.com](https://supabase.com)
2. Run `supabase/schema.sql` in SQL Editor
3. Run `supabase/seed.sql` in SQL Editor
4. Copy `.env.example` → `.env` and fill in your keys:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-anon-key
```

The database adapter in `backend/database.py` auto-detects which backend to use.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/users` | List all user profiles |
| `POST` | `/api/users/add` | Add a new user dynamically |
| `POST` | `/api/pipeline/run` | Run pipeline for a user (`user_id`, `enable_zone2`) |
| `POST` | `/api/pipeline/compare` | Run pipeline for multiple users simultaneously |
| `GET` | `/api/hierarchy` | Get all 15 hierarchy levels |
| `GET` | `/api/nodes` | Get all knowledge nodes |
| `GET` | `/health` | Health check |
| `GET` | `/docs` | Swagger UI |

---

## Project Structure

```
brahmo-rules-engine/
├── README.md                        ← This file
├── data_sources.md                  ← Clinical data provenance
├── .env.example                     ← Environment template (no real keys)
├── docs/
│   └── architecture.md              ← Technical design decisions
├── supabase/
│   ├── schema.sql                   ← PostgreSQL table definitions
│   └── seed.sql                     ← 50 nodes + 8 user profiles
├── backend/
│   ├── main.py                      ← FastAPI app + all endpoints
│   ├── database.py                  ← SQLite / Supabase unified adapter
│   ├── pipeline/
│   │   ├── orchestrator.py          ← 6-stage pipeline runner
│   │   ├── permission_compiler.py   ← Stage 1: O(1) permission map
│   │   ├── entry_point_resolver.py  ← Stage 2: Dept → DAG leaf node
│   │   ├── bfs_traversal.py         ← Stage 3: Upward BFS with visited set
│   │   ├── zone2_injector.py        ← Stage 4: Global node injection
│   │   ├── five_check_filter.py     ← Stage 5: Sequential 5-check filter
│   │   └── candidate_assembler.py   ← Stage 6: Annotation + JSON output
│   ├── models/
│   │   ├── user.py
│   │   ├── node.py
│   │   └── candidate_set.py
│   └── tests/
│       ├── test_bfs.py              ← BFS correctness + multi-parent
│       ├── test_five_checks.py      ← Per-check unit tests
│       ├── test_pipeline.py         ← End-to-end count benchmarks
│       ├── test_unseen_user.py      ← Dynamic new user test
│       └── test_edge_cases.py       ← 23 brutal edge-case tests
└── frontend/                        ← Next.js 16 + React + Tailwind CSS
    └── src/
        ├── app/page.tsx             ← Main dashboard (self-contained)
        └── lib/
            ├── api.ts               ← API client + local fallback engine
            └── types.ts             ← TypeScript type definitions
```

---

## Architecture Decisions

See [`docs/architecture.md`](docs/architecture.md) for full rationale. Key decisions:

**Why SQLite by default?** Zero setup friction for evaluators. Same pipeline logic works with Supabase — only the database adapter changes.

**Why not RLS (Row-Level Security)?** For this assessment, application-level filtering is used (faster to build, identical security for a single-org demo). In production, Checks 1-4 would be SQL WHERE clauses enforced at the database layer so restricted data never travels over the network.

**Why is Zone 2 injected after BFS, not before?** BFS is a structural traversal — it should only walk the graph. Zone 2 nodes are globally relevant regardless of graph topology. Injecting them before BFS would contaminate the traversal logic. Injecting them before the 5 checks means they still go through compliance and permission filtering (critical — a Zone 2 node with MNPI tags is still invisible to uncleaned users).

**Why are checks strictly sequential?** Check 3 (Permission) must only see nodes that passed Check 2 (Compliance). A compliance-excluded node should never reach the permission check — this is the layered sieve principle. Parallel execution would break this.

**Why O(1) permission map?** Compiling once at session start and doing `permission_map[level_number]` is a dictionary lookup. The alternative — querying the database per node — produces an N+1 query problem on 500 nodes.

---

## Test Coverage

```
30 tests, 0 failures, 0 errors

Core:
  test_bfs_priya_ortho                    — BFS walks correct levels
  test_multi_parent_node_visited_once     — Multi-parent deduplication

Benchmarks:
  test_priya_pipeline_counts              — ~15 final nodes
  test_vikram_pipeline_counts             — ~22 final nodes  
  test_suresh_pipeline_counts             — ~40 final nodes

Security:
  test_mnpi_tag_enforcement               — N-O11 visible to HOD, not VIEWER
  test_department_isolation_zero_cross_leakage — Zero Cardiology in Priya's set
  test_silent_exclusion_no_forbidden_keys — No "access denied" strings

Edge Cases (23 tests):
  test_legal_hold_nodes_excluded          — LEGAL_HOLD blocked by Check 4
  test_bfs_cycle_prevention              — Self-loop in parent_ids handled
  test_arbitrary_role_no_crash           — Unknown role → graceful fallback
  test_zone2_toggle_affects_output       — Zone 2 ON/OFF changes output
  test_pipeline_timing_under_500ms       — < 500ms for all user types
  ... and 13 more
```

---

## Clinical Data Sources

See [`data_sources.md`](data_sources.md) for full provenance of all 50 seed knowledge nodes.
