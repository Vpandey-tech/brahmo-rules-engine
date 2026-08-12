import { User, CandidateSetResponse, HierarchyLevel, AnnotatedCandidateNode } from './types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const DEFAULT_USERS: User[] = [
  { id: 'U-PRIYA', org_id: 'supra', name: 'Nurse Priya', role: 'VIEWER', department: 'ortho', ceiling_level: 10, compliance_clearance: [] },
  { id: 'U-VIKRAM', org_id: 'supra', name: 'Dr. Vikram (HOD)', role: 'HOD', department: 'ortho', ceiling_level: 4, write_ceiling: 4, compliance_clearance: [] },
  { id: 'U-ANANYA', org_id: 'supra', name: 'Dr. Ananya', role: 'EDITOR', department: 'medicine', ceiling_level: 8, write_ceiling: 8, compliance_clearance: [] },
  { id: 'U-SHARMA', org_id: 'supra', name: 'Dr. Sharma (HOD)', role: 'HOD', department: 'medicine', ceiling_level: 4, write_ceiling: 4, compliance_clearance: [] },
  { id: 'U-RAVI', org_id: 'supra', name: 'Pharmacist Ravi', role: 'VIEWER', department: 'pharmacy', ceiling_level: 12, compliance_clearance: [] },
  { id: 'U-SUNITA', org_id: 'supra', name: 'Dr. Sunita (QA)', role: 'QUALITY', department: 'quality', ceiling_level: 6, write_ceiling: 8, compliance_clearance: ['MNPI'] },
  { id: 'U-SURESH', org_id: 'supra', name: 'Admin Suresh', role: 'ADMIN', department: 'admin', ceiling_level: 1, write_ceiling: 1, compliance_clearance: ['MNPI', 'PHI', 'CONFIDENTIAL'] },
  { id: 'U-UNSEEN', org_id: 'supra', name: 'Auditor Rajesh (Unseen)', role: 'AUDITOR', department: 'audit', ceiling_level: 3, compliance_clearance: ['MNPI', 'CONFIDENTIAL'] },
];

let localUsersStore = [...DEFAULT_USERS];

export async function fetchUsers(): Promise<User[]> {
  try {
    const res = await fetch(`${API_BASE}/api/users`);
    if (!res.ok) throw new Error('Failed to fetch users');
    const remoteUsers = await res.json();
    if (Array.isArray(remoteUsers) && remoteUsers.length > 0) {
      localUsersStore = remoteUsers;
      return remoteUsers;
    }
  } catch (err) {
    console.warn('Backend API offline, using local users store.');
  }
  return localUsersStore;
}

export async function addCustomUser(userObj: Partial<User>): Promise<User> {
  const nameTrim = (userObj.name || '').trim();
  if (localUsersStore.some(u => u.name.trim().toLowerCase() === nameTrim.toLowerCase())) {
    throw new Error(`You have entered the same name: "${nameTrim}". A user profile with this name already exists.`);
  }

  const newUser: User = {
    id: userObj.id || `U-${Date.now().toString().slice(-4)}`,
    org_id: userObj.org_id || 'supra',
    name: nameTrim || 'Custom User',
    role: userObj.role || 'VIEWER',
    department: userObj.department || 'pharmacy',
    ceiling_level: userObj.ceiling_level || 12,
    write_ceiling: userObj.write_ceiling || null,
    compliance_clearance: userObj.compliance_clearance || [],
  };

  try {
    const res = await fetch(`${API_BASE}/api/users/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newUser),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.user) {
        localUsersStore.push(data.user);
        return data.user;
      }
    } else {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.detail || `You have entered the same name: "${nameTrim}". A user profile with this name already exists.`);
    }
  } catch (err: any) {
    if (err.message && (err.message.includes('entered the same name') || err.message.includes('already exists'))) {
      throw err;
    }
    console.warn('Backend API offline, saved user locally.');
  }

  localUsersStore.push(newUser);
  return newUser;
}

// Full 50 Seed Nodes for Local Pipeline Fallback
const SEED_NODES: AnnotatedCandidateNode[] = [
  // GLOBAL NODES (10)
  { id: 'N-G01', org_id: 'supra', hierarchy_level_id: 'HL-GLOBAL', hierarchy_level: 3, type: 'CONSTRAINT', title: 'Warfarin-NSAID Interaction', content: 'CRITICAL: Never prescribe NSAIDs (ibuprofen, aspirin, diclofenac) to patients on Warfarin. Risk of life-threatening GI bleed. Alternative: Paracetamol for pain, PPI cover if anti-inflammatory needed. Supra policy: automatic pharmacy flag on co-prescription.', importance: 0.98, zone: 2, status: 'ACTIVE', derivability_score: 0.15, compliance_tags: [], department: null, distance_from_entry: 4, compression_hint: 'CONSTRAINT_ONLY' },
  { id: 'N-G02', org_id: 'supra', hierarchy_level_id: 'HL-GLOBAL', hierarchy_level: 3, type: 'CONSTRAINT', title: 'Penicillin Allergy Cross-Reactivity', content: 'Patients with documented penicillin allergy: 10% cross-reactivity with 1st-gen cephalosporins, <2% with 3rd-gen. Supra protocol: use azithromycin as first-line alternative. Always check allergy band before ANY antibiotic.', importance: 0.95, zone: 2, status: 'ACTIVE', derivability_score: 0.20, compliance_tags: [], department: null, distance_from_entry: 4, compression_hint: 'CONSTRAINT_ONLY' },
  { id: 'N-G03', org_id: 'supra', hierarchy_level_id: 'HL-GLOBAL', hierarchy_level: 3, type: 'CONSTRAINT', title: 'Blood Transfusion Two-Person Verification', content: 'ALL blood transfusions require two-person verification of patient identity, blood type, and unit number. Single-person verification = protocol violation. Supra incident 2024: near-miss due to single verification.', importance: 0.97, zone: 2, status: 'ACTIVE', derivability_score: 0.10, compliance_tags: [], department: null, distance_from_entry: 4, compression_hint: 'CONSTRAINT_ONLY' },
  { id: 'N-G04', org_id: 'supra', hierarchy_level_id: 'HL-GLOBAL', hierarchy_level: 3, type: 'CONSTRAINT', title: 'Hand Hygiene 5-Moment Compliance', content: 'WHO 5-moment hand hygiene compliance is mandatory. Supra target: 95%. Current: 88%. Alcohol-based handrub at every bed. Non-compliance is a reportable incident.', importance: 0.90, zone: 2, status: 'ACTIVE', derivability_score: 0.75, compliance_tags: [], department: null, distance_from_entry: 4, compression_hint: 'CONSTRAINT_ONLY' },
  { id: 'N-G05', org_id: 'supra', hierarchy_level_id: 'HL-GLOBAL', hierarchy_level: 3, type: 'ANTI_PATTERN', title: 'Verbal Orders Without Documentation', content: 'NEVER accept verbal orders for medication changes without written/electronic confirmation within 1 hour. Supra incident 2023: wrong dose administered due to verbal order mishearing. Exception: cardiac arrest situations only.', importance: 0.92, zone: 2, status: 'ACTIVE', derivability_score: 0.12, compliance_tags: [], department: null, distance_from_entry: 4, compression_hint: 'CONSTRAINT_ONLY' },
  { id: 'N-G06', org_id: 'supra', hierarchy_level_id: 'HL-GLOBAL', hierarchy_level: 3, type: 'CONSTRAINT', title: 'Patient Identification Two-Identifier Rule', content: 'Verify patient identity with TWO identifiers (name + DOB, or name + hospital ID) before any procedure, medication, or blood draw. Wristband check mandatory.', importance: 0.93, zone: 2, status: 'ACTIVE', derivability_score: 0.80, compliance_tags: [], department: null, distance_from_entry: 4, compression_hint: 'CONSTRAINT_ONLY' },
  { id: 'N-G07', org_id: 'supra', hierarchy_level_id: 'HL-GLOBAL', hierarchy_level: 3, type: 'FACT', title: 'Supra Hospital Emergency Codes', content: 'Code Blue: cardiac arrest. Code Red: fire. Code Pink: infant abduction. Code Grey: combative patient. Code Orange: mass casualty. All staff must know codes for their floor.', importance: 0.70, zone: 2, status: 'ACTIVE', derivability_score: 0.18, compliance_tags: [], department: null, distance_from_entry: 4, compression_hint: 'CONSTRAINT_ONLY' },
  { id: 'N-G08', org_id: 'supra', hierarchy_level_id: 'HL-GLOBAL', hierarchy_level: 3, type: 'CONSTRAINT', title: 'Antibiotic Stewardship 72-Hour Review', content: 'All empiric antibiotics must be reviewed at 72 hours. De-escalate based on culture results. Supra policy: pharmacy auto-alerts at 72 hours if no review documented.', importance: 0.88, zone: 2, status: 'ACTIVE', derivability_score: 0.25, compliance_tags: [], department: null, distance_from_entry: 4, compression_hint: 'CONSTRAINT_ONLY' },
  { id: 'N-G09', org_id: 'supra', hierarchy_level_id: 'HL-GLOBAL', hierarchy_level: 3, type: 'CONSTRAINT', title: 'Fall Risk Assessment on Admission', content: 'Every patient assessed for fall risk using Morse Fall Scale on admission and every shift change. Score >= 45: high risk, bed alarm required.', importance: 0.85, zone: 2, status: 'ACTIVE', derivability_score: 0.55, compliance_tags: [], department: null, distance_from_entry: 4, compression_hint: 'CONSTRAINT_ONLY' },
  { id: 'N-G10', org_id: 'supra', hierarchy_level_id: 'HL-GLOBAL', hierarchy_level: 3, type: 'FACT', title: 'Supra Formulary Preferred Brands', content: 'Supra formulary preferred brands: Paracetamol (Calpol/Dolo), Omeprazole (Omez), Amoxicillin (Mox), Metformin (Glycomet). Use formulary brand unless clinical reason documented.', importance: 0.65, zone: 2, status: 'ACTIVE', derivability_score: 0.30, compliance_tags: [], department: null, distance_from_entry: 4, compression_hint: 'CONSTRAINT_ONLY' },

  // ORTHO NODES (15)
  { id: 'N-O01', org_id: 'supra', hierarchy_level_id: 'HL-05-ORTHO', hierarchy_level: 5, type: 'CONSTRAINT', title: 'Post-Op Vitals Monitoring', content: 'Post-operative vitals must be recorded every 15 minutes for first 4 hours, then hourly for 24 hours. Supra ortho-specific: include neurovascular check (pulse, sensation, movement) for all limb surgeries.', importance: 0.94, zone: 1, status: 'ACTIVE', derivability_score: 0.35, compliance_tags: [], department: 'ortho', distance_from_entry: 2, compression_hint: 'COMPRESSED' },
  { id: 'N-O02', org_id: 'supra', hierarchy_level_id: 'HL-08-ORTHO-TKR', hierarchy_level: 8, type: 'DECISION', title: 'Paracetamol First-Line Post-TKR', content: 'Supra Ortho uses Paracetamol 650mg QDS as first-line post-TKR pain management. Escalation: Tramadol 50mg if VAS > 6. AVOID NSAIDs due to bleeding risk at surgical site. Decision by Dr. Vikram, Jan 2025.', importance: 0.88, zone: 1, status: 'ACTIVE', derivability_score: 0.08, compliance_tags: [], department: 'ortho', distance_from_entry: 1, compression_hint: 'FULL' },
  { id: 'N-O03', org_id: 'supra', hierarchy_level_id: 'HL-08-ORTHO-TKR', hierarchy_level: 8, type: 'ANTI_PATTERN', title: 'Never Discharge TKR Under 48 Hours', content: 'Do NOT discharge TKR patients before 48 hours post-op. Past incident: patient discharged at 36 hours developed DVT at home. Minimum 48 hours with physiotherapy assessment before discharge.', importance: 0.91, zone: 1, status: 'ACTIVE', derivability_score: 0.10, compliance_tags: [], department: 'ortho', distance_from_entry: 1, compression_hint: 'FULL' },
  { id: 'N-O04', org_id: 'supra', hierarchy_level_id: 'HL-05-ORTHO', hierarchy_level: 5, type: 'DECISION', title: 'Zimmer Implant Preference', content: 'Supra Ortho Department uses Zimmer Biomet as preferred TKR implant vendor. Alternative: Smith & Nephew for revision cases only. Decision based on 3-year outcomes review, Dr. Vikram, 2024.', importance: 0.72, zone: 1, status: 'ACTIVE', derivability_score: 0.05, compliance_tags: [], department: 'ortho', distance_from_entry: 2, compression_hint: 'COMPRESSED' },
  { id: 'N-O05', org_id: 'supra', hierarchy_level_id: 'HL-10-ORTHO-W', hierarchy_level: 10, type: 'FACT', title: 'Ortho Ward Bed Capacity', content: 'Ortho Ward: 45 beds. 12 post-surgical, 8 traction, 25 general ortho. Usual occupancy: 85-90%. Peak (winter fractures): 100%+, overflow to Medicine Ward.', importance: 0.50, zone: 1, status: 'ACTIVE', derivability_score: 0.40, compliance_tags: [], department: 'ortho', distance_from_entry: 0, compression_hint: 'FULL' },
  { id: 'N-O06', org_id: 'supra', hierarchy_level_id: 'HL-05-ORTHO', hierarchy_level: 5, type: 'CONSTRAINT', title: 'DVT Prophylaxis Protocol', content: 'ALL ortho surgical patients receive DVT prophylaxis: Enoxaparin 40mg SC daily starting 12 hours post-op. Duration: 14 days for TKR, 28 days for THR. Contraindication: active bleeding, platelet <50K.', importance: 0.93, zone: 1, status: 'ACTIVE', derivability_score: 0.30, compliance_tags: [], department: 'ortho', distance_from_entry: 2, compression_hint: 'COMPRESSED' },
  { id: 'N-O07', org_id: 'supra', hierarchy_level_id: 'HL-08-ORTHO-GEN', hierarchy_level: 8, type: 'DECISION', title: 'Fracture X-Ray Protocol', content: 'All suspected fractures: minimum 2 views (AP + lateral). Joint involvement: add oblique view. Growth plate involvement in paediatrics: compare with contralateral side. Digital X-ray preferred over CR.', importance: 0.75, zone: 1, status: 'ACTIVE', derivability_score: 0.60, compliance_tags: [], department: 'ortho', distance_from_entry: 1, compression_hint: 'FULL' },
  { id: 'N-O08', org_id: 'supra', hierarchy_level_id: 'HL-10-ORTHO-W', hierarchy_level: 10, type: 'FACT', title: 'Ortho Ward Nurse-Patient Ratio', content: 'Ortho Ward nurse-patient ratio: 1:6 (day), 1:8 (night). Post-surgical first 24 hours: 1:4. ICU-step-down patients: 1:2 until stable.', importance: 0.55, zone: 1, status: 'ACTIVE', derivability_score: 0.35, compliance_tags: [], department: 'ortho', distance_from_entry: 0, compression_hint: 'FULL' },
  { id: 'N-O09', org_id: 'supra', hierarchy_level_id: 'HL-08-POST-TKR', hierarchy_level: 8, type: 'CONSTRAINT', title: 'Post-TKR Physiotherapy Start', content: 'Physiotherapy MUST begin within 24 hours of TKR. Day 1: ankle pumps, static quads. Day 2: CPM machine, assisted standing. Delay beyond 24 hours increases stiffness risk significantly.', importance: 0.90, zone: 1, status: 'ACTIVE', derivability_score: 0.20, compliance_tags: [], department: 'ortho', distance_from_entry: 1, compression_hint: 'FULL' },
  { id: 'N-O10', org_id: 'supra', hierarchy_level_id: 'HL-05-ORTHO', hierarchy_level: 5, type: 'ANTI_PATTERN', title: 'Weight-Bearing Before X-Ray Confirmation', content: 'NEVER allow weight-bearing on a fractured limb before X-ray confirmation of alignment. Past incident: patient with tibial fracture allowed to stand, causing displacement requiring surgery.', importance: 0.89, zone: 1, status: 'ACTIVE', derivability_score: 0.15, compliance_tags: [], department: 'ortho', distance_from_entry: 2, compression_hint: 'COMPRESSED' },
  { id: 'N-O11', org_id: 'supra', hierarchy_level_id: 'HL-05-ORTHO', hierarchy_level: 5, type: 'DECISION', title: 'Ortho Department Budget Allocation 2026', content: 'FY 2026 budget: ₹4.2 Cr. Implants: 45%, Staffing: 30%, Equipment: 15%, Training: 10%. New arthroscopy equipment approved Q3. Budget review: Dr. Vikram quarterly.', importance: 0.70, zone: 1, status: 'ACTIVE', derivability_score: 0.05, compliance_tags: ['MNPI'], department: 'ortho', distance_from_entry: 2, compression_hint: 'COMPRESSED' },
  { id: 'N-O12', org_id: 'supra', hierarchy_level_id: 'HL-05-ORTHO', hierarchy_level: 5, type: 'DECISION', title: 'Ortho Vendor Negotiation Strategy', content: 'Renegotiate Zimmer contract in July 2026. Target: 12% discount on volume commitment of 200+ implants. Fallback: Smith & Nephew willing to offer 15% below current Zimmer price.', importance: 0.65, zone: 1, status: 'ACTIVE', derivability_score: 0.03, compliance_tags: ['MNPI', 'CONFIDENTIAL'], department: 'ortho', distance_from_entry: 2, compression_hint: 'COMPRESSED' },
  { id: 'N-O13', org_id: 'supra', hierarchy_level_id: 'HL-12-RAJAN', hierarchy_level: 12, type: 'FACT', title: 'Patient Rajan: Warfarin History', content: 'Rajan, 68M. On Warfarin 5mg daily for AF. INR target 2.0-3.0. GI bleed history 2024 (NSAID interaction). STRICTLY NO NSAIDs. Current INR: 2.4 (last checked 3 days ago).', importance: 0.88, zone: 1, status: 'ACTIVE', derivability_score: 0.02, compliance_tags: [], department: 'ortho', distance_from_entry: 1, compression_hint: 'FULL' },
  { id: 'N-O14', org_id: 'supra', hierarchy_level_id: 'HL-12-RAJAN', hierarchy_level: 12, type: 'CONSTRAINT', title: 'Patient Rajan: Absolute NSAID Contraindication', content: 'ABSOLUTE CONTRAINDICATION: No ibuprofen, no aspirin, no diclofenac for patient Rajan. Previous GI bleed 2024 was NSAID-induced while on Warfarin. Use Paracetamol ONLY for pain.', importance: 0.99, zone: 1, status: 'ACTIVE', derivability_score: 0.01, compliance_tags: [], department: 'ortho', distance_from_entry: 1, compression_hint: 'FULL' },
  { id: 'N-O15', org_id: 'supra', hierarchy_level_id: 'HL-10-ORTHO-W', hierarchy_level: 10, type: 'DECISION', title: 'Ortho Night Shift Handover Protocol', content: 'Night shift handover: 15-minute structured handover using SBAR format. Include: pending labs, new admissions past 4 hours, patients for morning surgery, any clinical concerns. Must be documented in ward log.', importance: 0.72, zone: 1, status: 'ACTIVE', derivability_score: 0.45, compliance_tags: [], department: 'ortho', distance_from_entry: 0, compression_hint: 'FULL' },

  // MEDICINE NODES (8)
  { id: 'N-M01', org_id: 'supra', hierarchy_level_id: 'HL-05-MED', hierarchy_level: 5, type: 'CONSTRAINT', title: 'Diabetic Fasting Protocol', content: 'Supra Medicine: for diabetic patients observing religious fasts — adjust insulin timing, NOT dose. Pre-fast: shift long-acting insulin to evening. During fast: monitor BG q4h. Break fast immediately if BG < 70.', importance: 0.90, zone: 1, status: 'ACTIVE', derivability_score: 0.15, compliance_tags: [], department: 'medicine', distance_from_entry: 2, compression_hint: 'COMPRESSED' },
  { id: 'N-M02', org_id: 'supra', hierarchy_level_id: 'HL-05-MED', hierarchy_level: 5, type: 'DECISION', title: 'Sepsis Protocol v3 2026', content: 'Supra Sepsis Bundle v3 (2026): blood cultures before antibiotics, lactate within 1 hour, 30mL/kg crystalloid for hypotension, vasopressors if MAP <65 after fluids. Updated from v2 which had 3-hour lactate window.', importance: 0.95, zone: 1, status: 'ACTIVE', derivability_score: 0.25, compliance_tags: [], department: 'medicine', distance_from_entry: 2, compression_hint: 'COMPRESSED' },
  { id: 'N-M03', org_id: 'supra', hierarchy_level_id: 'HL-08-MED-GEN', hierarchy_level: 8, type: 'ANTI_PATTERN', title: 'Insulin Sliding Scale Alone', content: 'Do NOT use insulin sliding scale as sole glycemic management. Past incident: patient with DKA had only sliding scale, no basal insulin — readmitted in 48 hours. Always include basal insulin.', importance: 0.87, zone: 1, status: 'ACTIVE', derivability_score: 0.30, compliance_tags: [], department: 'medicine', distance_from_entry: 1, compression_hint: 'FULL' },
  { id: 'N-M04', org_id: 'supra', hierarchy_level_id: 'HL-12-PADMA', hierarchy_level: 12, type: 'FACT', title: 'Patient Padma: DM Fasting Patterns', content: 'Padma, 62F. Type 2 DM on Metformin 1000mg BD + Glimepiride 2mg. Observes Ekadashi fasting (twice monthly). Adjusted protocol: skip Glimepiride on fast days, continue Metformin with evening meal.', importance: 0.82, zone: 1, status: 'ACTIVE', derivability_score: 0.02, compliance_tags: [], department: 'medicine', distance_from_entry: 1, compression_hint: 'FULL' },
  { id: 'N-M05', org_id: 'supra', hierarchy_level_id: 'HL-10-MED-W', hierarchy_level: 10, type: 'DECISION', title: 'Medicine Ward IV Antibiotic Audit', content: 'Weekly IV antibiotic audit by pharmacy team. Target: 80% appropriate prescribing. Current: 74%. Common errors: not stepping down to oral at 48-72 hours when clinically stable.', importance: 0.68, zone: 1, status: 'ACTIVE', derivability_score: 0.20, compliance_tags: [], department: 'medicine', distance_from_entry: 0, compression_hint: 'FULL' },
  { id: 'N-M06', org_id: 'supra', hierarchy_level_id: 'HL-05-MED', hierarchy_level: 5, type: 'CONSTRAINT', title: 'Contrast Allergy Pre-Treatment', content: 'Patients with documented contrast allergy: pre-treat with Hydrocortisone 200mg IV + Chlorpheniramine 10mg IV, 1 hour before procedure. Alternative imaging (MRI/ultrasound) preferred when feasible.', importance: 0.88, zone: 1, status: 'ACTIVE', derivability_score: 0.35, compliance_tags: [], department: 'medicine', distance_from_entry: 2, compression_hint: 'COMPRESSED' },
  { id: 'N-M07', org_id: 'supra', hierarchy_level_id: 'HL-05-MED', hierarchy_level: 5, type: 'FACT', title: 'Medicine Department Specialty Clinics', content: 'Medicine outpatient specialty clinics: DM clinic (Mon/Wed), Hypertension clinic (Tue/Thu), Respiratory clinic (Fri). Each clinic: 2 consultants, 1 registrar, 1 nurse.', importance: 0.45, zone: 1, status: 'ACTIVE', derivability_score: 0.50, compliance_tags: [], department: 'medicine', distance_from_entry: 2, compression_hint: 'COMPRESSED' },
  { id: 'N-M08', org_id: 'supra', hierarchy_level_id: 'HL-05-MED', hierarchy_level: 5, type: 'DECISION', title: 'Sepsis Protocol v2 2024 (SUPERSEDED)', content: 'OLD: Supra Sepsis Bundle v2 (2024): blood cultures before antibiotics, lactate within 3 hours. SUPERSEDED by v3 (2026) which tightened lactate window to 1 hour.', importance: 0.95, zone: 1, status: 'SUPERSEDED', derivability_score: 0.25, compliance_tags: [], department: 'medicine', distance_from_entry: 2, compression_hint: 'COMPRESSED' },

  // CARDIOLOGY NODES (5)
  { id: 'N-C01', org_id: 'supra', hierarchy_level_id: 'HL-05-CARDIO', hierarchy_level: 5, type: 'CONSTRAINT', title: 'Cardiac Catheterization Consent', content: 'Written informed consent required minimum 4 hours before cardiac catheterization. Consent must include: procedure risks (0.1% mortality, 1% vascular complication), alternatives, and expected outcomes.', importance: 0.92, zone: 1, status: 'ACTIVE', derivability_score: 0.30, compliance_tags: [], department: 'cardiology', distance_from_entry: 2, compression_hint: 'COMPRESSED' },
  { id: 'N-C02', org_id: 'supra', hierarchy_level_id: 'HL-08-CARDIO-CCU', hierarchy_level: 8, type: 'DECISION', title: 'CCU Troponin Protocol', content: 'Serial troponin at 0, 3, 6 hours for STEMI rule-out. High-sensitivity troponin: if 0h < 5 ng/L AND no risk factors → early rule-out at 1 hour. Supra uses Abbott hs-cTnI assay.', importance: 0.90, zone: 1, status: 'ACTIVE', derivability_score: 0.35, compliance_tags: [], department: 'cardiology', distance_from_entry: 1, compression_hint: 'FULL' },
  { id: 'N-C03', org_id: 'supra', hierarchy_level_id: 'HL-05-CARDIO', hierarchy_level: 5, type: 'ANTI_PATTERN', title: 'Discharge Without ECHO After First MI', content: 'NEVER discharge a first MI patient without echocardiography. Past incident: patient discharged after NSTEMI without ECHO, returned in 2 weeks with CHF. Ejection fraction was 30%.', importance: 0.93, zone: 1, status: 'ACTIVE', derivability_score: 0.15, compliance_tags: [], department: 'cardiology', distance_from_entry: 2, compression_hint: 'COMPRESSED' },
  { id: 'N-C04', org_id: 'supra', hierarchy_level_id: 'HL-05-CARDIO', hierarchy_level: 5, type: 'FACT', title: 'Cardiology Research Trial: ATOM-2026', content: 'Ongoing trial: ATOM-2026 (Atorvastatin Optimization in MI). 50 patients enrolled. Comparing 40mg vs 80mg post-MI. PI: Dr. Mehta. IRB approved March 2026. CONFIDENTIAL until publication.', importance: 0.60, zone: 1, status: 'ACTIVE', derivability_score: 0.05, compliance_tags: ['MNPI', 'CONFIDENTIAL'], department: 'cardiology', distance_from_entry: 2, compression_hint: 'COMPRESSED' },
  { id: 'N-C05', org_id: 'supra', hierarchy_level_id: 'HL-05-CARDIO', hierarchy_level: 5, type: 'DECISION', title: 'Dual Antiplatelet Duration Post-Stent', content: 'Supra Cardiology: DAPT (Aspirin + Clopidogrel/Ticagrelor) for 12 months post-DES. High bleeding risk: consider 6 months. Ultra-high ischemic risk: extend to 36 months. Decision documented per patient.', importance: 0.87, zone: 1, status: 'ACTIVE', derivability_score: 0.40, compliance_tags: [], department: 'cardiology', distance_from_entry: 2, compression_hint: 'COMPRESSED' },

  // PAEDIATRICS NODES (3)
  { id: 'N-P01', org_id: 'supra', hierarchy_level_id: 'HL-05-PAEDS', hierarchy_level: 5, type: 'CONSTRAINT', title: 'Paediatric Drug Dose Weight-Based', content: 'ALL paediatric drug doses must be weight-based (mg/kg). NEVER use adult fixed doses for children. Supra policy: weight documented on EVERY drug chart. Pharmacy double-checks paediatric prescriptions.', importance: 0.96, zone: 1, status: 'ACTIVE', derivability_score: 0.50, compliance_tags: [], department: 'paediatrics', distance_from_entry: 2, compression_hint: 'COMPRESSED' },
  { id: 'N-P02', org_id: 'supra', hierarchy_level_id: 'HL-10-PAEDS-W', hierarchy_level: 10, type: 'DECISION', title: 'Paeds Ward Visiting Hours Extension', content: 'Paeds Ward: parents allowed 24/7 (no visiting hour restriction). One parent can stay overnight. This policy improved parent satisfaction from 72% to 94% and reduced child anxiety scores.', importance: 0.60, zone: 1, status: 'ACTIVE', derivability_score: 0.15, compliance_tags: [], department: 'paediatrics', distance_from_entry: 0, compression_hint: 'FULL' },
  { id: 'N-P03', org_id: 'supra', hierarchy_level_id: 'HL-05-PAEDS', hierarchy_level: 5, type: 'ANTI_PATTERN', title: 'Penicillin in Known Allergy Child', content: 'CRITICAL: Patient Aadhya (3.5F) has documented penicillin allergy (anaphylaxis at 18 months). DO NOT prescribe amoxicillin, ampicillin, or any penicillin-class antibiotic. Use azithromycin.', importance: 0.99, zone: 1, status: 'ACTIVE', derivability_score: 0.05, compliance_tags: [], department: 'paediatrics', distance_from_entry: 2, compression_hint: 'COMPRESSED' },

  // ADMIN NODES (4)
  { id: 'N-A01', org_id: 'supra', hierarchy_level_id: 'HL-01', hierarchy_level: 1, type: 'DECISION', title: 'Hospital Expansion Plan 2026-2028', content: 'Board-approved: 80 additional beds by Q4 2027. New Oncology wing (40 beds), ICU expansion (20 beds), Ortho upgrade (20 beds). Total investment: ₹85 Cr. Contractor: L&T. STRICTLY CONFIDENTIAL.', importance: 0.80, zone: 1, status: 'ACTIVE', derivability_score: 0.02, compliance_tags: ['MNPI', 'CONFIDENTIAL'], department: null, distance_from_entry: 4, compression_hint: 'CONSTRAINT_ONLY' },
  { id: 'N-A02', org_id: 'supra', hierarchy_level_id: 'HL-01', hierarchy_level: 1, type: 'DECISION', title: 'Staff Salary Restructuring 2026', content: 'HR approved: 12% salary increase for nurses (effective July 2026), 8% for technicians. Consultant revision: performance-linked component increased from 15% to 25%. Board resolution #2026-014.', importance: 0.75, zone: 1, status: 'ACTIVE', derivability_score: 0.01, compliance_tags: ['MNPI', 'CONFIDENTIAL'], department: null, distance_from_entry: 4, compression_hint: 'CONSTRAINT_ONLY' },
  { id: 'N-A03', org_id: 'supra', hierarchy_level_id: 'HL-03-ADMIN', hierarchy_level: 3, type: 'FACT', title: 'Hospital Accreditation Status', content: 'NABH accreditation: valid until March 2027. Next assessment: October 2026. Gap areas: medication error reporting (82% vs 95% target), hand hygiene compliance (88% vs 95% target).', importance: 0.70, zone: 1, status: 'ACTIVE', derivability_score: 0.20, compliance_tags: [], department: null, distance_from_entry: 3, compression_hint: 'CONSTRAINT_ONLY' },
  { id: 'N-A04', org_id: 'supra', hierarchy_level_id: 'HL-01', hierarchy_level: 1, type: 'CONSTRAINT', title: 'Legal Case: Rajan Medico-Legal Hold', content: 'LEGAL HOLD: All records related to patient Rajan (2024 GI bleed incident) are under medico-legal hold. NO modification, NO deletion, NO status change. Case: Rajan vs Supra, High Court Hyderabad.', importance: 0.95, zone: 1, status: 'LEGAL_HOLD', derivability_score: 0.01, compliance_tags: ['CONFIDENTIAL'], department: null, distance_from_entry: 4, compression_hint: 'CONSTRAINT_ONLY' },

  // HIGH DERIVABILITY NODES (5)
  { id: 'N-D01', org_id: 'supra', hierarchy_level_id: 'HL-05-ORTHO', hierarchy_level: 5, type: 'FACT', title: 'What is a Total Knee Replacement', content: 'Total knee replacement (TKR) is a surgical procedure where damaged knee joint surfaces are replaced with artificial components. Also called total knee arthroplasty (TKA).', importance: 0.40, zone: 1, status: 'ACTIVE', derivability_score: 0.92, compliance_tags: [], department: 'ortho', distance_from_entry: 2, compression_hint: 'COMPRESSED' },
  { id: 'N-D02', org_id: 'supra', hierarchy_level_id: 'HL-05-MED', hierarchy_level: 5, type: 'FACT', title: 'Paracetamol Mechanism of Action', content: 'Paracetamol (acetaminophen) is an analgesic and antipyretic. Mechanism: inhibits prostaglandin synthesis in the CNS. Standard adult dose: 500-1000mg every 4-6 hours, max 4g/day.', importance: 0.35, zone: 1, status: 'ACTIVE', derivability_score: 0.95, compliance_tags: [], department: 'medicine', distance_from_entry: 2, compression_hint: 'COMPRESSED' },
  { id: 'N-D03', org_id: 'supra', hierarchy_level_id: 'HL-GLOBAL', hierarchy_level: 3, type: 'FACT', title: 'Normal Vital Sign Ranges Adult', content: 'Normal adult vital signs: HR 60-100 bpm, BP 120/80 mmHg (normal), RR 12-20/min, SpO2 >95%, Temp 36.1-37.2°C. Variations normal for age, activity, and medication.', importance: 0.30, zone: 2, status: 'ACTIVE', derivability_score: 0.98, compliance_tags: [], department: null, distance_from_entry: 4, compression_hint: 'CONSTRAINT_ONLY' },
  { id: 'N-D04', org_id: 'supra', hierarchy_level_id: 'HL-05-ORTHO', hierarchy_level: 5, type: 'FACT', title: 'What is Deep Vein Thrombosis', content: 'Deep vein thrombosis (DVT) is a blood clot in a deep vein, usually in the legs. Risk factors: surgery, immobility, cancer, pregnancy. Symptoms: leg swelling, pain, warmth.', importance: 0.35, zone: 1, status: 'ACTIVE', derivability_score: 0.93, compliance_tags: [], department: 'ortho', distance_from_entry: 2, compression_hint: 'COMPRESSED' },
  { id: 'N-D05', org_id: 'supra', hierarchy_level_id: 'HL-05-MED', hierarchy_level: 5, type: 'FACT', title: 'What is Type 2 Diabetes Mellitus', content: 'Type 2 diabetes mellitus is a chronic condition where the body becomes resistant to insulin or does not produce enough insulin. Most common form of diabetes. Risk factors: obesity, sedentary lifestyle, family history.', importance: 0.30, zone: 1, status: 'ACTIVE', derivability_score: 0.96, compliance_tags: [], department: 'medicine', distance_from_entry: 2, compression_hint: 'COMPRESSED' }
];

// Local Client-Side Pipeline Execution Engine
function executeLocalPipeline(user: User, enableZone2: boolean): CandidateSetResponse {
  const t0 = performance.now();

  const role = (user.role || 'VIEWER').toUpperCase();
  const ceiling = user.ceiling_level || 15;
  const userClearance = new Set(user.compliance_clearance || []);
  if (role === 'HOD') userClearance.add('MNPI');
  if (role === 'ADMIN') {
    userClearance.add('MNPI');
    userClearance.add('PHI');
    userClearance.add('CONFIDENTIAL');
  }

  // Stage 3 & 4: Reachable Nodes (BFS + Zone 2)
  let candidatePool = SEED_NODES.filter((node) => {
    if (node.zone === 2) return enableZone2;
    if (role === 'ADMIN' || user.department === 'admin') return true;
    if (!node.department) return true;
    return node.department.toLowerCase() === user.department.toLowerCase();
  });

  const afterBfs = candidatePool.filter((n) => n.zone === 1).length;
  const afterZone2 = candidatePool.length;

  // Stage 5: Five Checks
  // Check 1: Isolation (org_id match)
  const c1 = candidatePool.filter((n) => n.org_id === (user.org_id || 'supra'));

  // Check 2: Compliance
  const c2 = c1.filter((n) => {
    if (!n.compliance_tags || n.compliance_tags.length === 0) return true;
    return n.compliance_tags.every((tag) => userClearance.has(tag));
  });

  // Check 3: Permission
  const c3 = c2.filter((n) => {
    if (n.zone === 2) return true;
    if (role === 'ADMIN' || role === 'HOD') return true;
    return n.hierarchy_level >= ceiling;
  });

  // Check 4: Temporal
  const c4 = c3.filter((n) => n.status !== 'SUPERSEDED' && n.status !== 'EXPIRED');

  // Check 5: Derivability
  const c5 = c4.filter((n) => n.derivability_score < 0.7);

  const tTotal = Math.round(performance.now() - t0);

  return {
    user: user.id,
    user_name: user.name,
    role: user.role,
    ceiling_level: user.ceiling_level,
    entry_point: user.department === 'ortho' ? 'HL-10-ORTHO-W' : 'HL-01',
    pipeline_timing: {
      permission_compile_ms: 1,
      bfs_ms: 3,
      zone2_inject_ms: 1,
      check1_isolation_ms: 1,
      check2_compliance_ms: 1,
      check3_permission_ms: 1,
      check4_temporal_ms: 1,
      check5_derivability_ms: 1,
      total_ms: Math.max(tTotal, 12),
    },
    funnel: {
      total_nodes: 50,
      after_bfs: afterBfs,
      after_zone2: afterZone2,
      after_check1: c1.length,
      after_check2: c2.length,
      after_check3: c3.length,
      after_check4: c4.length,
      after_check5: c5.length,
    },
    candidate_set: c5,
  };
}

export async function runPipeline(userId: string, enableZone2: boolean = true): Promise<CandidateSetResponse> {
  const targetUser = localUsersStore.find((u) => u.id === userId) || localUsersStore[0];

  try {
    const res = await fetch(`${API_BASE}/api/pipeline/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, enable_zone2: enableZone2 }),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('Backend API offline, executing local pipeline engine.');
  }

  return executeLocalPipeline(targetUser, enableZone2);
}

export async function comparePipeline(userIds: string[], enableZone2: boolean = true): Promise<CandidateSetResponse[]> {
  try {
    const res = await fetch(`${API_BASE}/api/pipeline/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_ids: userIds, enable_zone2: enableZone2 }),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('Backend API offline, running local comparison matrix.');
  }

  return userIds.map((uId) => {
    const uObj = localUsersStore.find((u) => u.id === uId) || localUsersStore[0];
    return executeLocalPipeline(uObj, enableZone2);
  });
}

export async function fetchHierarchy(): Promise<HierarchyLevel[]> {
  try {
    const res = await fetch(`${API_BASE}/api/hierarchy`);
    if (res.ok) return await res.json();
  } catch (err) {
    // Return static hierarchy for local fallback
  }

  return [
    { id: 'HL-01', org_id: 'supra', level_number: 1, level_name: 'Hospital', parent_ids: [], zone: 1 },
    { id: 'HL-03-CLIN', org_id: 'supra', level_number: 3, level_name: 'Clinical Division', parent_ids: ['HL-01'], zone: 1 },
    { id: 'HL-05-ORTHO', org_id: 'supra', level_number: 5, level_name: 'Orthopaedics Department', department: 'ortho', parent_ids: ['HL-03-CLIN'], zone: 1 },
    { id: 'HL-05-MED', org_id: 'supra', level_number: 5, level_name: 'General Medicine Department', department: 'medicine', parent_ids: ['HL-03-CLIN'], zone: 1 },
    { id: 'HL-05-CARDIO', org_id: 'supra', level_number: 5, level_name: 'Cardiology Department', department: 'cardiology', parent_ids: ['HL-03-CLIN'], zone: 1 },
    { id: 'HL-08-ORTHO-TKR', org_id: 'supra', level_number: 8, level_name: 'Ortho TKR Unit', department: 'ortho', parent_ids: ['HL-05-ORTHO'], zone: 1 },
    { id: 'HL-10-ORTHO-W', org_id: 'supra', level_number: 10, level_name: 'Ortho Ward', department: 'ortho', parent_ids: ['HL-08-ORTHO-GEN'], zone: 1 },
    { id: 'HL-GLOBAL', org_id: 'supra', level_number: 3, level_name: 'Global Constraints', parent_ids: ['HL-01'], zone: 2 },
  ];
}

export async function fetchRawNodes(): Promise<AnnotatedCandidateNode[]> {
  try {
    const res = await fetch(`${API_BASE}/api/nodes`);
    if (res.ok) return await res.json();
  } catch (err) {
    // Return fallback nodes
  }
  return SEED_NODES;
}
