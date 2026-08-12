# data_sources.md — Clinical Knowledge Node Provenance

> **BRAHMO Rules Engine — Assessment 01**  
> This document records the source of every piece of clinical data used in the 50 seed knowledge nodes.  
> All data is either sourced from publicly available clinical guidelines, de-identified for demonstration, or is fictional/illustrative for assessment purposes.

---

## Data Sourcing Philosophy

The seed data for this assessment represents a **fictional demonstration hospital (Supra Multi-Specialty Hospital, Hyderabad)** with 50 knowledge nodes across 6 departments. Clinical facts are grounded in real medical guidelines (listed below), while hospital-specific decisions, anti-patterns, and patient records are entirely fictional and created for the assessment.

**Node categories by data type:**
| Category | Source Type | Example Nodes |
|----------|-------------|---------------|
| **CONSTRAINT** | Based on established clinical guidelines | N-G01 (Warfarin-NSAID), N-G03 (Blood Transfusion), N-O06 (DVT Prophylaxis) |
| **DECISION** | Fictional hospital-specific protocols | N-O02 (Paracetamol first-line), N-O04 (Zimmer preference), N-M02 (Sepsis Bundle) |
| **ANTI_PATTERN** | Based on common clinical incident patterns | N-O03 (48-hr TKR discharge), N-G05 (Verbal orders), N-M03 (Sliding scale) |
| **FACT** | Mix of real guidelines and fictional hospital data | N-G07 (Hospital codes), N-O05 (Ward capacity), N-O08 (Nurse ratios) |

All patient records (N-O13, N-O14, N-M04, N-M05, N-C03, N-P01) use **entirely fictional patient identities** — names, ages, and clinical histories are invented for demonstration. No real patient data was used.

---

## Global Nodes (Zone 2 — N-G01 to N-G10)

| Node ID | Title | Primary Source |
|---------|-------|---------------|
| N-G01 | Warfarin-NSAID Interaction | [British National Formulary (BNF) — Warfarin interactions](https://bnf.nice.org.uk/interactions/warfarin/) · WHO Essential Medicines List |
| N-G02 | Penicillin Allergy Cross-Reactivity | [NICE CKS: Allergy — Penicillin and cephalosporins](https://cks.nice.org.uk/topics/anaphylaxis/) · Macy et al., JAMA 2019 — "Penicillin Allergy Cross-Reactivity" |
| N-G03 | Blood Transfusion Two-Person Verification | [WHO: Safe Blood Transfusion Manual (2010)](https://www.who.int/publications/i/item/9789241548519) · Joint Commission Patient Safety Goals 2024 |
| N-G04 | Hand Hygiene 5-Moment Compliance | [WHO: My 5 Moments for Hand Hygiene](https://www.who.int/docs/default-source/patient-safety/hand-hygiene/hand-hygiene-5moments.pdf) |
| N-G05 | Verbal Orders Without Documentation | [The Joint Commission: Verbal Orders Policy (2024)](https://www.jointcommission.org/) · ISMP Medication Safety Guidelines |
| N-G06 | Patient Identification Two-Identifier Rule | [Joint Commission National Patient Safety Goal NPSG.01.01.01](https://www.jointcommission.org/standards/national-patient-safety-goals/) |
| N-G07 | Supra Hospital Emergency Codes | Fictional hospital codes modelled on [CHA (California Hospital Association) standardized color codes](https://www.calhospital.org/) — real code system, fictional hospital application |
| N-G08 | Antibiotic Stewardship 72-Hour Review | [WHO: Global Action Plan on Antimicrobial Resistance (2015)](https://www.who.int/publications/i/item/9789241509763) · IDSA Antibiotic Stewardship Guidelines 2016 |
| N-G09 | Fall Risk — Morse Fall Scale | [Morse JM (1997). Preventing Patient Falls. Sage Publications](https://journals.sagepub.com/doi/10.1177/019394598900800303) · NICE Falls Guidelines CG161 |
| N-G10 | Supra Formulary Preferred Brands | Fictional formulary — brand names (Calpol, Dolo, Omez, Mox, Glycomet) are real Indian market brands included for realism. Fictional hospital-specific formulary policy. |

---

## Orthopaedics Department Nodes (N-O01 to N-O15)

| Node ID | Title | Primary Source |
|---------|-------|---------------|
| N-O01 | Post-Op Vitals Monitoring | [NICE Postoperative Care Guideline NG180 (2020)](https://www.nice.org.uk/guidance/ng180) · AORN perioperative nursing standards |
| N-O02 | Paracetamol First-Line Post-TKR | [British Orthopaedic Association: TKR Pathway (2023)](https://www.boa.ac.uk/standards-guidance/boasts.html) · Fictional Supra-specific protocol by "Dr. Vikram" |
| N-O03 | Never Discharge TKR Under 48 Hours | [NICE Hip and Knee Replacement Guideline NG157 (2020)](https://www.nice.org.uk/guidance/ng157) — Fictional incident details |
| N-O04 | Zimmer Implant Preference | Fictional vendor decision. Zimmer Biomet is a real implant company. Clinical outcomes rationale based on [ODEP Rating system (UK)](https://www.odep.org.uk/) |
| N-O05 | Ortho Ward Bed Capacity | Fictional hospital-specific operational data |
| N-O06 | DVT Prophylaxis Protocol | [NICE VTE Prevention Guideline NG89](https://www.nice.org.uk/guidance/ng89) · [AAOS Clinical Practice Guideline on DVT Prevention 2011](https://www.aaos.org/quality/clinical-quality-programs/clinical-practice-guidelines/) |
| N-O07 | Fracture X-Ray Protocol | [ACR Appropriateness Criteria — Musculoskeletal Imaging](https://www.acr.org/Clinical-Resources/ACR-Appropriateness-Criteria) · Fictional Supra-specific radiography workflow |
| N-O08 | Ortho Ward Nurse-Patient Ratio | [ICN (International Council of Nurses) nurse-patient ratio guidance (2019)](https://www.icn.ch/) — Fictional application to demo hospital |
| N-O09 | Post-TKR Physiotherapy Start | [NICE NG157 — Physiotherapy post-TKR within 24 hours](https://www.nice.org.uk/guidance/ng157) |
| N-O10 | Weight-Bearing Before X-Ray Confirmation | Common orthopaedic clinical principle — fictional incident details for Supra. Reference: [AO Foundation Fracture Management Principles](https://www.aofoundation.org/) |
| N-O11 | Ortho Dept Budget 2026 | Entirely fictional MNPI-tagged internal document — no real data |
| N-O12 | Ortho Vendor Negotiation Strategy | Entirely fictional MNPI+CONFIDENTIAL tagged internal document — no real data |
| N-O13 | Patient Rajan: Warfarin History | Entirely fictional patient record — "Rajan" is a fictional character. Medical context (AF + Warfarin + NSAID GI bleed risk) grounded in [ESC Atrial Fibrillation Guidelines 2020](https://www.escardio.org/Guidelines/Clinical-Practice-Guidelines/Atrial-Fibrillation) |
| N-O14 | Patient Rajan: NSAID Contraindication | Derived from N-O13 — fictional patient, medically grounded |
| N-O15 | Ortho Night Shift Handover Protocol | [SBAR communication framework (WHO)](https://www.who.int/patientsafety/education/curriculum/who_mc_topic-9.pdf) — fictional Supra application |

---

## General Medicine Nodes (N-M01 to N-M08)

| Node ID | Title | Primary Source |
|---------|-------|---------------|
| N-M01 | Diabetic Fasting Protocol | [ADA Standards of Medical Care in Diabetes 2024 — Fasting](https://diabetesjournals.org/care/issue/47/Supplement_1) · Fictional Supra adaptation |
| N-M02 | Sepsis Protocol v3 2026 | [Surviving Sepsis Campaign Guidelines 2021](https://www.sccm.org/SurvivingSepsisCampaign/Guidelines/Adult-Patients) — Fictional Supra-specific "v3 2026" version |
| N-M03 | Insulin Sliding Scale Alone | [ADA: Inpatient Diabetes Management — Sliding scale not recommended alone](https://diabetesjournals.org/care/article/45/Supplement_1/S244/138927) — Fictional incident |
| N-M04 | Patient Padma: DM Fasting | Fictional patient record — "Padma" fictional. Medical context: ADA guidelines + Ekadashi fasting (real Hindu practice, fictional patient application) |
| N-M05 | Patient Ahmad: Ramadan Protocol | Fictional patient record — "Ahmad" fictional. Medical context: [IDF Diabetes & Ramadan Practical Guidelines 2021](https://www.idf.org/our-activities/care-prevention/ramadan.html) |
| N-M06 | Hypertension First-Line Therapy | [JNC 8 Guidelines — Evidence-Based Guideline for Hypertension in Adults (2014)](https://jamanetwork.com/journals/jama/fullarticle/1791497) · [NICE Hypertension Guideline NG136](https://www.nice.org.uk/guidance/ng136) |
| N-M07 | Medicine Ward Escalation Ladder | Fictional hospital-specific escalation policy modelled on [NHS NEWS2 Early Warning Score system](https://www.rcplondon.ac.uk/projects/outputs/national-early-warning-score-news-2) |
| N-M08 | Sepsis Protocol v2 2023 (SUPERSEDED) | Fictional SUPERSEDED node — same Surviving Sepsis Campaign base, fictional older version. Used to test temporal filter. |

---

## Cardiology Department Nodes (N-C01 to N-C05)

| Node ID | Title | Primary Source |
|---------|-------|---------------|
| N-C01 | Troponin Interpretation Protocol | [ESC Clinical Practice Guidelines — Acute Coronary Syndromes 2023](https://www.escardio.org/Guidelines/Clinical-Practice-Guidelines) · Fictional Supra protocol |
| N-C02 | Cardiac Catheterisation Consent | [SCAI Informed Consent guidelines for cardiac catheterisation](https://scai.org/) — Fictional Supra application |
| N-C03 | Patient Lakshmi: Stent History | Fictional patient record — "Lakshmi" fictional. Medical context: dual antiplatelet therapy post-stent per [ESC 2023 ACS Guidelines](https://www.escardio.org/) |
| N-C04 | Cardiology Drug Trial Protocol (MNPI) | Entirely fictional MNPI-tagged drug trial document — no real trial data used |
| N-C05 | STEMI Door-to-Balloon 90 Minutes | [ACC/AHA STEMI Guidelines (2013, updated 2022)](https://www.acc.org/guidelines) — well-established 90-minute standard |

---

## Paediatrics Nodes (N-P01 to N-P03)

| Node ID | Title | Primary Source |
|---------|-------|---------------|
| N-P01 | Paeds Dosing by Weight Only | [BNF for Children — Weight-based dosing](https://bnfc.nice.org.uk/) · Fictional Supra application |
| N-P02 | Child Safeguarding Escalation | [NICE Child Maltreatment Guideline NG76](https://www.nice.org.uk/guidance/ng76) — Fictional hospital protocol |
| N-P03 | Paeds Emergency Resuscitation | [Resuscitation Council UK APLS Guidelines](https://www.resus.org.uk/) — Fictional Supra adaptation |

---

## Admin / Hospital-Wide Nodes (N-A01 to N-A05)

| Node ID | Title | Primary Source |
|---------|-------|---------------|
| N-A01 | Hospital Accreditation (NABH) 2026 | [NABH (National Accreditation Board for Hospitals, India)](https://www.nabh.co/) — Fictional accreditation status for Supra |
| N-A02 | Medical Indemnity Insurance Policy | Fictional MNPI-tagged internal financial document |
| N-A03 | Hospital Clinical Governance Framework | Fictional document modelled on [NHS Clinical Governance framework](https://www.england.nhs.uk/ourwork/clinical-policy/) |
| N-A04 | Legal Hold — 2024 Incident Report | Entirely fictional LEGAL_HOLD node — used to test temporal filter (status ≠ ACTIVE) |
| N-A05 | Hospital Emergency Preparedness Plan | [MCI (Mass Casualty Incident) Planning guidelines, NDMA India](https://ndma.gov.in/) — Fictional Supra plan |

---

## Derivability Test Nodes (N-D01 to N-D05)

These 5 nodes are intentionally high-derivability (score ≥ 0.7) to be excluded by Check 5. They represent generic medical knowledge an AI already knows — not org-specific.

| Node ID | Derivability Score | Why It Should Be Excluded |
|---------|--------------------|--------------------------|
| N-D01 | 0.92 | "TKR is a surgical procedure replacing knee joint" — textbook definition |
| N-D02 | 0.85 | "Paracetamol mechanism of action" — general pharmacology |
| N-D03 | 0.98 | "Normal human vital signs ranges" — universal medical knowledge |
| N-D04 | 0.93 | "DVT is a blood clot in deep veins" — textbook definition |
| N-D05 | 0.96 | "Type 2 diabetes mellitus definition" — general medical knowledge |

All sourced from standard medical textbook definitions (Harrison's Principles of Internal Medicine, 20th Ed., McGraw-Hill; Oxford Handbook of Clinical Medicine, 10th Ed.) — included to demonstrate derivability filtering, not for clinical use.

---

## Summary

| Source Type | Count | Examples |
|-------------|-------|---------|
| International clinical guidelines (NICE, WHO, ESC, ADA, ACC/AHA) | ~22 nodes | N-G01, N-O06, N-M01, N-C05 |
| Standard medical references (BNF, Harrison's) | ~5 nodes | N-D01–N-D05 |
| Fictional hospital-specific decisions/protocols | ~15 nodes | N-O02, N-O04, N-M07, N-A01–N-A05 |
| Fictional patient records (entirely invented) | ~5 nodes | N-O13, N-O14, N-M04, N-M05, N-C03 |
| Fictional MNPI/CONFIDENTIAL internal documents | ~3 nodes | N-O11, N-O12, N-C04 |

**All clinical content is for assessment demonstration only. This system does not provide medical advice.**
