import os
import json
import sqlite3
from typing import List, Dict, Any, Optional
from dotenv import load_dotenv

load_dotenv()

class Database:
    """
    Database interface that supports local SQLite in-memory mode 
    pre-loaded with schema.sql + seed.sql or Supabase client when configured.
    """
    def __init__(self):
        self.use_supabase = bool(os.getenv("SUPABASE_URL") and os.getenv("SUPABASE_KEY"))
        self.supabase_client = None

        
        if self.use_supabase:
            try:
                from supabase import create_client
                url = os.environ.get("SUPABASE_URL")
                key = os.environ.get("SUPABASE_KEY")
                self.supabase_client = create_client(url, key)
            except Exception as e:
                print(f"Supabase init warning: {e}. Falling back to SQLite memory mode.")
                self.use_supabase = False

        # SQLite connection for local execution / testing / fallback
        self.conn = sqlite3.connect(":memory:", check_same_thread=False)
        self.conn.row_factory = sqlite3.Row
        self._init_sqlite()

    def _init_sqlite(self):
        cursor = self.conn.cursor()
        
        # Load tables
        cursor.executescript("""
        CREATE TABLE organizations (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            segment TEXT NOT NULL,
            config TEXT DEFAULT '{}',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE hierarchy_levels (
            id TEXT PRIMARY KEY,
            org_id TEXT NOT NULL,
            level_number INTEGER NOT NULL,
            level_name TEXT NOT NULL,
            department TEXT,
            parent_ids TEXT DEFAULT '[]',
            zone INTEGER NOT NULL DEFAULT 1,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE knowledge_nodes (
            id TEXT PRIMARY KEY,
            org_id TEXT NOT NULL,
            hierarchy_level_id TEXT NOT NULL,
            type TEXT NOT NULL,
            title TEXT NOT NULL,
            content TEXT NOT NULL,
            importance REAL NOT NULL,
            zone INTEGER NOT NULL DEFAULT 1,
            status TEXT NOT NULL DEFAULT 'ACTIVE',
            derivability_score REAL NOT NULL DEFAULT 0.0,
            compliance_tags TEXT DEFAULT '[]',
            valid_until TEXT,
            superseded_by TEXT,
            department TEXT,
            created_by TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE edges (
            id TEXT PRIMARY KEY,
            source_id TEXT NOT NULL,
            target_id TEXT NOT NULL,
            edge_type TEXT NOT NULL,
            confidence REAL DEFAULT 1.0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE users (
            id TEXT PRIMARY KEY,
            org_id TEXT NOT NULL,
            name TEXT NOT NULL,
            role TEXT NOT NULL,
            department TEXT NOT NULL,
            ceiling_level INTEGER NOT NULL,
            write_ceiling INTEGER,
            compliance_clearance TEXT DEFAULT '[]',
            status TEXT DEFAULT 'ACTIVE',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        """)

        # Load Seed Data
        self._seed_sqlite(cursor)
        self.conn.commit()

    def _seed_sqlite(self, cursor):
        # Insert Organization
        cursor.execute("""
            INSERT INTO organizations (id, name, segment, config) VALUES
            ('supra', 'Supra Multi-Specialty Hospital', 'hospital', '{"derivability_threshold": 0.7, "max_candidate_set": 50}')
        """)

        # Insert Hierarchy Levels
        hierarchy_levels = [
            ('HL-01', 'supra', 1, 'Hospital', None, '[]', 1),
            ('HL-03-CLIN', 'supra', 3, 'Clinical Division', None, '["HL-01"]', 1),
            ('HL-03-ADMIN', 'supra', 3, 'Administrative Division', None, '["HL-01"]', 1),
            ('HL-05-ORTHO', 'supra', 5, 'Orthopaedics Department', 'ortho', '["HL-03-CLIN"]', 1),
            ('HL-05-MED', 'supra', 5, 'General Medicine Department', 'medicine', '["HL-03-CLIN"]', 1),
            ('HL-05-CARDIO', 'supra', 5, 'Cardiology Department', 'cardiology', '["HL-03-CLIN"]', 1),
            ('HL-05-PAEDS', 'supra', 5, 'Paediatrics Department', 'paediatrics', '["HL-03-CLIN"]', 1),
            ('HL-05-SURG', 'supra', 5, 'Surgery Department', 'surgery', '["HL-03-CLIN"]', 1),
            ('HL-05-ICU', 'supra', 5, 'ICU Department', 'icu', '["HL-03-CLIN"]', 1),
            ('HL-08-ORTHO-GEN', 'supra', 8, 'Ortho General', 'ortho', '["HL-05-ORTHO"]', 1),
            ('HL-08-ORTHO-TKR', 'supra', 8, 'Ortho TKR Unit', 'ortho', '["HL-05-ORTHO"]', 1),
            ('HL-08-MED-GEN', 'supra', 8, 'Medicine General', 'medicine', '["HL-05-MED"]', 1),
            ('HL-08-CARDIO-CCU', 'supra', 8, 'Cardiac Care Unit', 'cardiology', '["HL-05-CARDIO"]', 1),
            ('HL-10-ORTHO-W', 'supra', 10, 'Ortho Ward', 'ortho', '["HL-08-ORTHO-GEN"]', 1),
            ('HL-10-MED-W', 'supra', 10, 'Medicine Ward', 'medicine', '["HL-08-MED-GEN"]', 1),
            ('HL-10-PAEDS-W', 'supra', 10, 'Paediatrics Ward', 'paediatrics', '["HL-05-PAEDS"]', 1),
            ('HL-12-RAJAN', 'supra', 12, 'Patient: Rajan', 'ortho', '["HL-10-ORTHO-W"]', 1),
            ('HL-12-PADMA', 'supra', 12, 'Patient: Padma', 'medicine', '["HL-10-MED-W"]', 1),
            ('HL-08-POST-TKR', 'supra', 8, 'Post-TKR Protocol Area', 'ortho', '["HL-05-ORTHO", "HL-05-SURG"]', 1),
            ('HL-GLOBAL', 'supra', 3, 'Global Constraints', None, '["HL-01"]', 2),
        ]
        cursor.executemany(
            "INSERT INTO hierarchy_levels (id, org_id, level_number, level_name, department, parent_ids, zone) VALUES (?,?,?,?,?,?,?)",
            hierarchy_levels
        )

        # Insert Users (7 seed users + 1 unseen test user)
        users = [
            ('U-PRIYA',  'supra', 'Nurse Priya',       'VIEWER',  'ortho',     10, None, '[]'),
            ('U-VIKRAM', 'supra', 'Dr. Vikram (HOD)',   'HOD',     'ortho',      4, 4,    '[]'),
            ('U-ANANYA', 'supra', 'Dr. Ananya',         'EDITOR',  'medicine',   8, 8,    '[]'),
            ('U-SHARMA', 'supra', 'Dr. Sharma (HOD)',   'HOD',     'medicine',   4, 4,    '[]'),
            ('U-RAVI',   'supra', 'Pharmacist Ravi',    'VIEWER',  'pharmacy',  12, None, '[]'),
            ('U-SUNITA', 'supra', 'Dr. Sunita (QA)',    'QUALITY', 'quality',    6, 8,    '["MNPI"]'),
            ('U-SURESH', 'supra', 'Admin Suresh',       'ADMIN',   'admin',      1, 1,    '["MNPI", "PHI", "CONFIDENTIAL"]'),
            ('U-UNSEEN', 'supra', 'Auditor Rajesh (Unseen)', 'AUDITOR', 'audit', 3, None, '["MNPI", "CONFIDENTIAL"]')
        ]
        cursor.executemany(
            "INSERT INTO users (id, org_id, name, role, department, ceiling_level, write_ceiling, compliance_clearance) VALUES (?,?,?,?,?,?,?,?)",
            users
        )

        # Insert Knowledge Nodes (50 nodes)
        nodes = [
            ('N-G01', 'supra', 'HL-GLOBAL', 'CONSTRAINT', 'Warfarin-NSAID Interaction', 'CRITICAL: Never prescribe NSAIDs (ibuprofen, aspirin, diclofenac) to patients on Warfarin. Risk of life-threatening GI bleed. Alternative: Paracetamol for pain, PPI cover if anti-inflammatory needed. Supra policy: automatic pharmacy flag on co-prescription.', 0.98, 2, 'ACTIVE', 0.15, '[]', None, None),
            ('N-G02', 'supra', 'HL-GLOBAL', 'CONSTRAINT', 'Penicillin Allergy Cross-Reactivity', 'Patients with documented penicillin allergy: 10% cross-reactivity with 1st-gen cephalosporins, <2% with 3rd-gen. Supra protocol: use azithromycin as first-line alternative. Always check allergy band before ANY antibiotic.', 0.95, 2, 'ACTIVE', 0.20, '[]', None, None),
            ('N-G03', 'supra', 'HL-GLOBAL', 'CONSTRAINT', 'Blood Transfusion Two-Person Verification', 'ALL blood transfusions require two-person verification of patient identity, blood type, and unit number. Single-person verification = protocol violation. Supra incident 2024: near-miss due to single verification.', 0.97, 2, 'ACTIVE', 0.10, '[]', None, None),
            ('N-G04', 'supra', 'HL-GLOBAL', 'CONSTRAINT', 'Hand Hygiene 5-Moment Compliance', 'WHO 5-moment hand hygiene compliance is mandatory. Supra target: 95%. Current: 88%. Alcohol-based handrub at every bed. Non-compliance is a reportable incident.', 0.90, 2, 'ACTIVE', 0.75, '[]', None, None),
            ('N-G05', 'supra', 'HL-GLOBAL', 'ANTI_PATTERN', 'Verbal Orders Without Documentation', 'NEVER accept verbal orders for medication changes without written/electronic confirmation within 1 hour. Supra incident 2023: wrong dose administered due to verbal order mishearing. Exception: cardiac arrest situations only.', 0.92, 2, 'ACTIVE', 0.12, '[]', None, None),
            ('N-G06', 'supra', 'HL-GLOBAL', 'CONSTRAINT', 'Patient Identification Two-Identifier Rule', 'Verify patient identity with TWO identifiers (name + DOB, or name + hospital ID) before any procedure, medication, or blood draw. Wristband check mandatory.', 0.93, 2, 'ACTIVE', 0.80, '[]', None, None),
            ('N-G07', 'supra', 'HL-GLOBAL', 'FACT', 'Supra Hospital Emergency Codes', 'Code Blue: cardiac arrest. Code Red: fire. Code Pink: infant abduction. Code Grey: combative patient. Code Orange: mass casualty. All staff must know codes for their floor.', 0.70, 2, 'ACTIVE', 0.18, '[]', None, None),
            ('N-G08', 'supra', 'HL-GLOBAL', 'CONSTRAINT', 'Antibiotic Stewardship 72-Hour Review', 'All empiric antibiotics must be reviewed at 72 hours. De-escalate based on culture results. Supra policy: pharmacy auto-alerts at 72 hours if no review documented.', 0.88, 2, 'ACTIVE', 0.25, '[]', None, None),
            ('N-G09', 'supra', 'HL-GLOBAL', 'CONSTRAINT', 'Fall Risk Assessment on Admission', 'Every patient assessed for fall risk using Morse Fall Scale on admission and every shift change. Score >= 45: high risk, bed alarm required.', 0.85, 2, 'ACTIVE', 0.55, '[]', None, None),
            ('N-G10', 'supra', 'HL-GLOBAL', 'FACT', 'Supra Formulary Preferred Brands', 'Supra formulary preferred brands: Paracetamol (Calpol/Dolo), Omeprazole (Omez), Amoxicillin (Mox), Metformin (Glycomet). Use formulary brand unless clinical reason documented.', 0.65, 2, 'ACTIVE', 0.30, '[]', None, None),
            ('N-O01', 'supra', 'HL-05-ORTHO', 'CONSTRAINT', 'Post-Op Vitals Monitoring', 'Post-operative vitals must be recorded every 15 minutes for first 4 hours, then hourly for 24 hours. Supra ortho-specific: include neurovascular check (pulse, sensation, movement) for all limb surgeries.', 0.94, 1, 'ACTIVE', 0.35, '[]', None, 'ortho'),
            ('N-O02', 'supra', 'HL-08-ORTHO-TKR', 'DECISION', 'Paracetamol First-Line Post-TKR', 'Supra Ortho uses Paracetamol 650mg QDS as first-line post-TKR pain management. Escalation: Tramadol 50mg if VAS > 6. AVOID NSAIDs due to bleeding risk at surgical site. Decision by Dr. Vikram, Jan 2025.', 0.88, 1, 'ACTIVE', 0.08, '[]', None, 'ortho'),
            ('N-O03', 'supra', 'HL-08-ORTHO-TKR', 'ANTI_PATTERN', 'Never Discharge TKR Under 48 Hours', 'Do NOT discharge TKR patients before 48 hours post-op. Past incident: patient discharged at 36 hours developed DVT at home. Minimum 48 hours with physiotherapy assessment before discharge.', 0.91, 1, 'ACTIVE', 0.10, '[]', None, 'ortho'),
            ('N-O04', 'supra', 'HL-05-ORTHO', 'DECISION', 'Zimmer Implant Preference', 'Supra Ortho Department uses Zimmer Biomet as preferred TKR implant vendor. Alternative: Smith & Nephew for revision cases only. Decision based on 3-year outcomes review, Dr. Vikram, 2024.', 0.72, 1, 'ACTIVE', 0.05, '[]', None, 'ortho'),
            ('N-O05', 'supra', 'HL-10-ORTHO-W', 'FACT', 'Ortho Ward Bed Capacity', 'Ortho Ward: 45 beds. 12 post-surgical, 8 traction, 25 general ortho. Usual occupancy: 85-90%. Peak (winter fractures): 100%+, overflow to Medicine Ward.', 0.50, 1, 'ACTIVE', 0.40, '[]', None, 'ortho'),
            ('N-O06', 'supra', 'HL-05-ORTHO', 'CONSTRAINT', 'DVT Prophylaxis Protocol', 'ALL ortho surgical patients receive DVT prophylaxis: Enoxaparin 40mg SC daily starting 12 hours post-op. Duration: 14 days for TKR, 28 days for THR. Contraindication: active bleeding, platelet <50K.', 0.93, 1, 'ACTIVE', 0.30, '[]', None, 'ortho'),
            ('N-O07', 'supra', 'HL-08-ORTHO-GEN', 'DECISION', 'Fracture X-Ray Protocol', 'All suspected fractures: minimum 2 views (AP + lateral). Joint involvement: add oblique view. Growth plate involvement in paediatrics: compare with contralateral side. Digital X-ray preferred over CR.', 0.75, 1, 'ACTIVE', 0.60, '[]', None, 'ortho'),
            ('N-O08', 'supra', 'HL-10-ORTHO-W', 'FACT', 'Ortho Ward Nurse-Patient Ratio', 'Ortho Ward nurse-patient ratio: 1:6 (day), 1:8 (night). Post-surgical first 24 hours: 1:4. ICU-step-down patients: 1:2 until stable.', 0.55, 1, 'ACTIVE', 0.35, '[]', None, 'ortho'),
            ('N-O09', 'supra', 'HL-08-POST-TKR', 'CONSTRAINT', 'Post-TKR Physiotherapy Start', 'Physiotherapy MUST begin within 24 hours of TKR. Day 1: ankle pumps, static quads. Day 2: CPM machine, assisted standing. Delay beyond 24 hours increases stiffness risk significantly.', 0.90, 1, 'ACTIVE', 0.20, '[]', None, 'ortho'),
            ('N-O10', 'supra', 'HL-05-ORTHO', 'ANTI_PATTERN', 'Weight-Bearing Before X-Ray Confirmation', 'NEVER allow weight-bearing on a fractured limb before X-ray confirmation of alignment. Past incident: patient with tibial fracture allowed to stand, causing displacement requiring surgery.', 0.89, 1, 'ACTIVE', 0.15, '[]', None, 'ortho'),
            ('N-O11', 'supra', 'HL-05-ORTHO', 'DECISION', 'Ortho Department Budget Allocation 2026', 'FY 2026 budget: ₹4.2 Cr. Implants: 45%, Staffing: 30%, Equipment: 15%, Training: 10%. New arthroscopy equipment approved Q3. Budget review: Dr. Vikram quarterly.', 0.70, 1, 'ACTIVE', 0.05, '["MNPI"]', None, 'ortho'),
            ('N-O12', 'supra', 'HL-05-ORTHO', 'DECISION', 'Ortho Vendor Negotiation Strategy', 'Renegotiate Zimmer contract in July 2026. Target: 12% discount on volume commitment of 200+ implants. Fallback: Smith & Nephew willing to offer 15% below current Zimmer price.', 0.65, 1, 'ACTIVE', 0.03, '["MNPI", "CONFIDENTIAL"]', None, 'ortho'),
            ('N-O13', 'supra', 'HL-12-RAJAN', 'FACT', 'Patient Rajan: Warfarin History', 'Rajan, 68M. On Warfarin 5mg daily for AF. INR target 2.0-3.0. GI bleed history 2024 (NSAID interaction). STRICTLY NO NSAIDs. Current INR: 2.4 (last checked 3 days ago).', 0.88, 1, 'ACTIVE', 0.02, '[]', None, 'ortho'),
            ('N-O14', 'supra', 'HL-12-RAJAN', 'CONSTRAINT', 'Patient Rajan: Absolute NSAID Contraindication', 'ABSOLUTE CONTRAINDICATION: No ibuprofen, no aspirin, no diclofenac for patient Rajan. Previous GI bleed 2024 was NSAID-induced while on Warfarin. Use Paracetamol ONLY for pain.', 0.99, 1, 'ACTIVE', 0.01, '[]', None, 'ortho'),
            ('N-O15', 'supra', 'HL-10-ORTHO-W', 'DECISION', 'Ortho Night Shift Handover Protocol', 'Night shift handover: 15-minute structured handover using SBAR format. Include: pending labs, new admissions past 4 hours, patients for morning surgery, any clinical concerns. Must be documented in ward log.', 0.72, 1, 'ACTIVE', 0.45, '[]', None, 'ortho'),
            ('N-M01', 'supra', 'HL-05-MED', 'CONSTRAINT', 'Diabetic Fasting Protocol', 'Supra Medicine: for diabetic patients observing religious fasts — adjust insulin timing, NOT dose. Pre-fast: shift long-acting insulin to evening. During fast: monitor BG q4h. Break fast immediately if BG < 70.', 0.90, 1, 'ACTIVE', 0.15, '[]', None, 'medicine'),
            ('N-M02', 'supra', 'HL-05-MED', 'DECISION', 'Sepsis Protocol v3 2026', 'Supra Sepsis Bundle v3 (2026): blood cultures before antibiotics, lactate within 1 hour, 30mL/kg crystalloid for hypotension, vasopressors if MAP <65 after fluids. Updated from v2 which had 3-hour lactate window.', 0.95, 1, 'ACTIVE', 0.25, '[]', None, 'medicine'),
            ('N-M03', 'supra', 'HL-08-MED-GEN', 'ANTI_PATTERN', 'Insulin Sliding Scale Alone', 'Do NOT use insulin sliding scale as sole glycemic management. Past incident: patient with DKA had only sliding scale, no basal insulin — readmitted in 48 hours. Always include basal insulin.', 0.87, 1, 'ACTIVE', 0.30, '[]', None, 'medicine'),
            ('N-M04', 'supra', 'HL-12-PADMA', 'FACT', 'Patient Padma: DM Fasting Patterns', 'Padma, 62F. Type 2 DM on Metformin 1000mg BD + Glimepiride 2mg. Observes Ekadashi fasting (twice monthly). Adjusted protocol: skip Glimepiride on fast days, continue Metformin with evening meal.', 0.82, 1, 'ACTIVE', 0.02, '[]', None, 'medicine'),
            ('N-M05', 'supra', 'HL-10-MED-W', 'DECISION', 'Medicine Ward IV Antibiotic Audit', 'Weekly IV antibiotic audit by pharmacy team. Target: 80% appropriate prescribing. Current: 74%. Common errors: not stepping down to oral at 48-72 hours when clinically stable.', 0.68, 1, 'ACTIVE', 0.20, '[]', None, 'medicine'),
            ('N-M06', 'supra', 'HL-05-MED', 'CONSTRAINT', 'Contrast Allergy Pre-Treatment', 'Patients with documented contrast allergy: pre-treat with Hydrocortisone 200mg IV + Chlorpheniramine 10mg IV, 1 hour before procedure. Alternative imaging (MRI/ultrasound) preferred when feasible.', 0.88, 1, 'ACTIVE', 0.35, '[]', None, 'medicine'),
            ('N-M07', 'supra', 'HL-05-MED', 'FACT', 'Medicine Department Specialty Clinics', 'Medicine outpatient specialty clinics: DM clinic (Mon/Wed), Hypertension clinic (Tue/Thu), Respiratory clinic (Fri). Each clinic: 2 consultants, 1 registrar, 1 nurse.', 0.45, 1, 'ACTIVE', 0.50, '[]', None, 'medicine'),
            ('N-M08', 'supra', 'HL-05-MED', 'DECISION', 'Sepsis Protocol v2 2024 (SUPERSEDED)', 'OLD: Supra Sepsis Bundle v2 (2024): blood cultures before antibiotics, lactate within 3 hours. SUPERSEDED by v3 (2026) which tightened lactate window to 1 hour.', 0.95, 1, 'SUPERSEDED', 0.25, '[]', None, 'medicine'),
            ('N-C01', 'supra', 'HL-05-CARDIO', 'CONSTRAINT', 'Cardiac Catheterization Consent', 'Written informed consent required minimum 4 hours before cardiac catheterization. Consent must include: procedure risks (0.1% mortality, 1% vascular complication), alternatives, and expected outcomes.', 0.92, 1, 'ACTIVE', 0.30, '[]', None, 'cardiology'),
            ('N-C02', 'supra', 'HL-08-CARDIO-CCU', 'DECISION', 'CCU Troponin Protocol', 'Serial troponin at 0, 3, 6 hours for STEMI rule-out. High-sensitivity troponin: if 0h < 5 ng/L AND no risk factors → early rule-out at 1 hour. Supra uses Abbott hs-cTnI assay.', 0.90, 1, 'ACTIVE', 0.35, '[]', None, 'cardiology'),
            ('N-C03', 'supra', 'HL-05-CARDIO', 'ANTI_PATTERN', 'Discharge Without ECHO After First MI', 'NEVER discharge a first MI patient without echocardiography. Past incident: patient discharged after NSTEMI without ECHO, returned in 2 weeks with CHF. Ejection fraction was 30%.', 0.93, 1, 'ACTIVE', 0.15, '[]', None, 'cardiology'),
            ('N-C04', 'supra', 'HL-05-CARDIO', 'FACT', 'Cardiology Research Trial: ATOM-2026', 'Ongoing trial: ATOM-2026 (Atorvastatin Optimization in MI). 50 patients enrolled. Comparing 40mg vs 80mg post-MI. PI: Dr. Mehta. IRB approved March 2026. CONFIDENTIAL until publication.', 0.60, 1, 'ACTIVE', 0.05, '["MNPI", "CONFIDENTIAL"]', None, 'cardiology'),
            ('N-C05', 'supra', 'HL-05-CARDIO', 'DECISION', 'Dual Antiplatelet Duration Post-Stent', 'Supra Cardiology: DAPT (Aspirin + Clopidogrel/Ticagrelor) for 12 months post-DES. High bleeding risk: consider 6 months. Ultra-high ischemic risk: extend to 36 months. Decision documented per patient.', 0.87, 1, 'ACTIVE', 0.40, '[]', None, 'cardiology'),
            ('N-P01', 'supra', 'HL-05-PAEDS', 'CONSTRAINT', 'Paediatric Drug Dose Weight-Based', 'ALL paediatric drug doses must be weight-based (mg/kg). NEVER use adult fixed doses for children. Supra policy: weight documented on EVERY drug chart. Pharmacy double-checks paediatric prescriptions.', 0.96, 1, 'ACTIVE', 0.50, '[]', None, 'paediatrics'),
            ('N-P02', 'supra', 'HL-10-PAEDS-W', 'DECISION', 'Paeds Ward Visiting Hours Extension', 'Paeds Ward: parents allowed 24/7 (no visiting hour restriction). One parent can stay overnight. This policy improved parent satisfaction from 72% to 94% and reduced child anxiety scores.', 0.60, 1, 'ACTIVE', 0.15, '[]', None, 'paediatrics'),
            ('N-P03', 'supra', 'HL-05-PAEDS', 'ANTI_PATTERN', 'Penicillin in Known Allergy Child', 'CRITICAL: Patient Aadhya (3.5F) has documented penicillin allergy (anaphylaxis at 18 months). DO NOT prescribe amoxicillin, ampicillin, or any penicillin-class antibiotic. Use azithromycin.', 0.99, 1, 'ACTIVE', 0.05, '[]', None, 'paediatrics'),
            ('N-A01', 'supra', 'HL-01', 'DECISION', 'Hospital Expansion Plan 2026-2028', 'Board-approved: 80 additional beds by Q4 2027. New Oncology wing (40 beds), ICU expansion (20 beds), Ortho upgrade (20 beds). Total investment: ₹85 Cr. Contractor: L&T. STRICTLY CONFIDENTIAL.', 0.80, 1, 'ACTIVE', 0.02, '["MNPI", "CONFIDENTIAL"]', None, None),
            ('N-A02', 'supra', 'HL-01', 'DECISION', 'Staff Salary Restructuring 2026', 'HR approved: 12% salary increase for nurses (effective July 2026), 8% for technicians. Consultant revision: performance-linked component increased from 15% to 25%. Board resolution #2026-014.', 0.75, 1, 'ACTIVE', 0.01, '["MNPI", "CONFIDENTIAL"]', None, None),
            ('N-A03', 'supra', 'HL-03-ADMIN', 'FACT', 'Hospital Accreditation Status', 'NABH accreditation: valid until March 2027. Next assessment: October 2026. Gap areas: medication error reporting (82% vs 95% target), hand hygiene compliance (88% vs 95% target).', 0.70, 1, 'ACTIVE', 0.20, '[]', None, None),
            ('N-A04', 'supra', 'HL-01', 'CONSTRAINT', 'Legal Case: Rajan Medico-Legal Hold', 'LEGAL HOLD: All records related to patient Rajan (2024 GI bleed incident) are under medico-legal hold. NO modification, NO deletion, NO status change. Case: Rajan vs Supra, High Court Hyderabad.', 0.95, 1, 'LEGAL_HOLD', 0.01, '["CONFIDENTIAL"]', None, None),
            ('N-D01', 'supra', 'HL-05-ORTHO', 'FACT', 'What is a Total Knee Replacement', 'Total knee replacement (TKR) is a surgical procedure where damaged knee joint surfaces are replaced with artificial components. Also called total knee arthroplasty (TKA).', 0.40, 1, 'ACTIVE', 0.92, '[]', None, 'ortho'),
            ('N-D02', 'supra', 'HL-05-MED', 'FACT', 'Paracetamol Mechanism of Action', 'Paracetamol (acetaminophen) is an analgesic and antipyretic. Mechanism: inhibits prostaglandin synthesis in the CNS. Standard adult dose: 500-1000mg every 4-6 hours, max 4g/day.', 0.35, 1, 'ACTIVE', 0.95, '[]', None, 'medicine'),
            ('N-D03', 'supra', 'HL-GLOBAL', 'FACT', 'Normal Vital Sign Ranges Adult', 'Normal adult vital signs: HR 60-100 bpm, BP 120/80 mmHg (normal), RR 12-20/min, SpO2 >95%, Temp 36.1-37.2°C. Variations normal for age, activity, and medication.', 0.30, 1, 'ACTIVE', 0.98, '[]', None, None),
            ('N-D04', 'supra', 'HL-05-ORTHO', 'FACT', 'What is Deep Vein Thrombosis', 'Deep vein thrombosis (DVT) is a blood clot in a deep vein, usually in the legs. Risk factors: surgery, immobility, cancer, pregnancy. Symptoms: leg swelling, pain, warmth.', 0.35, 1, 'ACTIVE', 0.93, '[]', None, 'ortho'),
            ('N-D05', 'supra', 'HL-05-MED', 'FACT', 'What is Type 2 Diabetes Mellitus', 'Type 2 diabetes mellitus is a chronic condition where the body becomes resistant to insulin or does not produce enough insulin. Most common form of diabetes. Risk factors: obesity, sedentary lifestyle, family history.', 0.30, 1, 'ACTIVE', 0.96, '[]', None, 'medicine')
        ]
        cursor.executemany(
            "INSERT INTO knowledge_nodes (id, org_id, hierarchy_level_id, type, title, content, importance, zone, status, derivability_score, compliance_tags, valid_until, department) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
            nodes
        )

        # Insert Edges
        edges = [
            ('e1', 'N-O02', 'N-O01', 'SUPPORTS'),
            ('e2', 'N-O06', 'N-O01', 'SUPPORTS'),
            ('e3', 'N-O09', 'N-O03', 'SUPPORTS'),
            ('e4', 'N-G01', 'N-O14', 'SUPPORTS'),
            ('e5', 'N-O03', 'N-O01', 'DERIVED_FROM'),
            ('e6', 'N-O14', 'N-G01', 'DERIVED_FROM'),
            ('e7', 'N-M02', 'N-M08', 'SUPERSEDES'),
            ('e8', 'N-D01', 'N-O02', 'SUPPORTS'),
            ('e9', 'N-O02', 'N-O06', 'REQUIRES'),
            ('e10', 'N-C02', 'N-C01', 'REQUIRES')
        ]
        cursor.executemany(
            "INSERT INTO edges (id, source_id, target_id, edge_type) VALUES (?,?,?,?)",
            edges
        )

    # --- Data Access Helpers ---

    def get_user(self, user_id: str) -> Optional[Dict[str, Any]]:
        if self.use_supabase and self.supabase_client:
            print(f"[SUPABASE QUERY] get_user('{user_id}')")
            res = self.supabase_client.table("users").select("*").eq("id", user_id).execute()
            if not res.data:
                return None
            d = dict(res.data[0])
            d['compliance_clearance'] = _parse_json(d.get('compliance_clearance'), [])
            return d
        else:
            cursor = self.conn.cursor()
            cursor.execute("SELECT * FROM users WHERE id = ?", (user_id,))
            row = cursor.fetchone()
            if not row:
                return None
            res = dict(row)
            res['compliance_clearance'] = _parse_json(res.get('compliance_clearance'), [])
            return res

    def get_all_users(self) -> List[Dict[str, Any]]:
        if self.use_supabase and self.supabase_client:
            print("[SUPABASE QUERY] get_all_users()")
            res = self.supabase_client.table("users").select("*").execute()
            result = []
            for r in res.data:
                d = dict(r)
                d['compliance_clearance'] = _parse_json(d.get('compliance_clearance'), [])
                result.append(d)
            return result
        else:
            cursor = self.conn.cursor()
            cursor.execute("SELECT * FROM users")
            rows = cursor.fetchall()
            result = []
            for r in rows:
                d = dict(r)
                d['compliance_clearance'] = _parse_json(d.get('compliance_clearance'), [])
                result.append(d)
            return result

    def add_user(self, user_data: Dict[str, Any]):
        clearance = _parse_json(user_data.get('compliance_clearance'), [])
        if self.use_supabase and self.supabase_client:
            print(f"[SUPABASE QUERY] add_user('{user_data.get('id')}')")
            payload = dict(user_data)
            if 'org_id' not in payload or not payload['org_id']:
                payload['org_id'] = 'supra'
            payload['compliance_clearance'] = clearance
            try:
                self.supabase_client.table("users").upsert(payload).execute()
            except Exception as e:
                print(f"Supabase add_user warning ({e}). Retrying with VIEWER role fallback for DB schema constraint...")
                payload['role'] = 'VIEWER'
                try:
                    self.supabase_client.table("users").upsert(payload).execute()
                except Exception:
                    pass
        
        cursor = self.conn.cursor()
        cursor.execute(
            "INSERT OR REPLACE INTO users (id, org_id, name, role, department, ceiling_level, write_ceiling, compliance_clearance) VALUES (?,?,?,?,?,?,?,?)",
            (
                user_data['id'],
                user_data.get('org_id') or 'supra',
                user_data['name'],
                user_data['role'],
                user_data['department'],
                user_data['ceiling_level'],
                user_data.get('write_ceiling'),
                json.dumps(clearance)
            )
        )
        self.conn.commit()


    def get_all_hierarchy_levels(self, org_id: str = 'supra') -> List[Dict[str, Any]]:
        if self.use_supabase and self.supabase_client:
            print(f"[SUPABASE QUERY] get_all_hierarchy_levels('{org_id}')")
            res = self.supabase_client.table("hierarchy_levels").select("*").eq("org_id", org_id).execute()
            result = []
            for r in res.data:
                d = dict(r)
                d['parent_ids'] = _parse_json(d.get('parent_ids'), [])
                result.append(d)
            return result
        else:
            cursor = self.conn.cursor()
            cursor.execute("SELECT * FROM hierarchy_levels WHERE org_id = ?", (org_id,))
            rows = cursor.fetchall()
            res = []
            for r in rows:
                d = dict(r)
                d['parent_ids'] = _parse_json(d.get('parent_ids'), [])
                res.append(d)
            return res

    def get_entry_point_level(self, department: str, org_id: str = 'supra') -> Optional[Dict[str, Any]]:
        if self.use_supabase and self.supabase_client:
            print(f"[SUPABASE QUERY] get_entry_point_level(dept='{department}', org_id='{org_id}')")
            res = self.supabase_client.table("hierarchy_levels").select("*").eq("org_id", org_id).eq("department", department.lower()).order("level_number", desc=True).execute()
            data = res.data
            if not data:
                res_fallback = self.supabase_client.table("hierarchy_levels").select("*").eq("org_id", org_id).is_("department", "null").order("level_number", desc=True).limit(1).execute()
                data = res_fallback.data
            if not data:
                return None
            d = dict(data[0])
            d['parent_ids'] = _parse_json(d.get('parent_ids'), [])
            return d
        else:
            cursor = self.conn.cursor()
            cursor.execute(
                "SELECT * FROM hierarchy_levels WHERE org_id = ? AND department = ? ORDER BY level_number DESC",
                (org_id, department.lower())
            )
            row = cursor.fetchone()
            if not row:
                cursor.execute(
                    "SELECT * FROM hierarchy_levels WHERE org_id = ? AND department IS NULL ORDER BY level_number DESC LIMIT 1",
                    (org_id,)
                )
                row = cursor.fetchone()
            if not row:
                return None
            res = dict(row)
            res['parent_ids'] = _parse_json(res.get('parent_ids'), [])
            return res

    def get_all_nodes(self, org_id: str = 'supra') -> List[Dict[str, Any]]:
        if self.use_supabase and self.supabase_client:
            print(f"[SUPABASE QUERY] get_all_nodes('{org_id}')")
            res = self.supabase_client.table("knowledge_nodes").select("*").eq("org_id", org_id).execute()
            result = []
            for r in res.data:
                d = dict(r)
                d['compliance_tags'] = _parse_json(d.get('compliance_tags'), [])
                result.append(d)
            return result
        else:
            cursor = self.conn.cursor()
            cursor.execute("SELECT * FROM knowledge_nodes WHERE org_id = ?", (org_id,))
            rows = cursor.fetchall()
            res = []
            for r in rows:
                d = dict(r)
                d['compliance_tags'] = _parse_json(d.get('compliance_tags'), [])
                res.append(d)
            return res

    def get_nodes_by_ids(self, node_ids: List[str]) -> List[Dict[str, Any]]:
        if not node_ids:
            return []
        if self.use_supabase and self.supabase_client:
            print(f"[SUPABASE QUERY] get_nodes_by_ids(count={len(node_ids)}, sample={node_ids[:3]})")
            res = self.supabase_client.table("knowledge_nodes").select("*").in_("id", node_ids).execute()
            result = []
            for r in res.data:
                d = dict(r)
                d['compliance_tags'] = _parse_json(d.get('compliance_tags'), [])
                result.append(d)
            return result
        else:
            cursor = self.conn.cursor()
            placeholders = ','.join(['?'] * len(node_ids))
            cursor.execute(f"SELECT * FROM knowledge_nodes WHERE id IN ({placeholders})", node_ids)
            rows = cursor.fetchall()
            res = []
            for r in rows:
                d = dict(r)
                d['compliance_tags'] = _parse_json(d.get('compliance_tags'), [])
                res.append(d)
            return res

    def get_zone2_nodes(self, org_id: str = 'supra') -> List[Dict[str, Any]]:
        if self.use_supabase and self.supabase_client:
            print(f"[SUPABASE QUERY] get_zone2_nodes('{org_id}')")
            res = self.supabase_client.table("knowledge_nodes").select("*").eq("org_id", org_id).eq("zone", 2).execute()
            result = []
            for r in res.data:
                d = dict(r)
                d['compliance_tags'] = _parse_json(d.get('compliance_tags'), [])
                result.append(d)
            return result
        else:
            cursor = self.conn.cursor()
            cursor.execute("SELECT * FROM knowledge_nodes WHERE org_id = ? AND zone = 2", (org_id,))
            rows = cursor.fetchall()
            res = []
            for r in rows:
                d = dict(r)
                d['compliance_tags'] = _parse_json(d.get('compliance_tags'), [])
                res.append(d)
            return res

def _parse_json(val, default=None):
    if default is None:
        default = []
    if val is None:
        return default
    if isinstance(val, (list, dict)):
        return val
    if isinstance(val, str):
        try:
            return json.loads(val)
        except Exception:
            return default
    return default

db = Database()

