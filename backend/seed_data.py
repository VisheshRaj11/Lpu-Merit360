import os
import sys
import hashlib
from PIL import Image, ImageDraw, ImageFont

# Ensure backend root is on sys.path
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from django.contrib.auth.hashers import make_password
from database.connection import init_mongo_connection
from database.models import (
    UserDocument,
    StudentProfileDocument,
    ApplicationDocument,
    DocumentRecord,
    ScholarshipRuleDocument,
    ScholarshipResultRecord,
    ExternalSchemeDocument,
    PolicyDocumentRecord,
    PolicyChunk,
    AuditLogRecord,
)
from apps.scholarships.engine import calculate_scholarship

def generate_sample_image(filepath, text_lines, is_blurry=False):
    """Creates a synthetic fake sample document image with watermarks"""
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    img = Image.new('RGB', (800, 600), color=(250, 250, 250))
    draw = ImageDraw.Draw(img)

    # Header border
    draw.rectangle([20, 20, 780, 580], outline=(40, 40, 60), width=3)
    draw.rectangle([30, 30, 770, 90], fill=(230, 235, 245), outline=(100, 110, 140))

    # Fake header text
    draw.text((50, 45), "CENTRAL BOARD OF SECONDARY EDUCATION - PROVISIONAL MARKSHEET", fill=(20, 30, 80))
    draw.text((50, 65), "[DEMO SPECIMEN - STRICTLY NON-OFFICIAL / FAKE DATA]", fill=(180, 40, 40))

    y = 120
    for line in text_lines:
        draw.text((50, y), line, fill=(30, 30, 30))
        y += 35

    # Decorative seal
    draw.ellipse([620, 440, 740, 560], outline=(180, 60, 60), width=3)
    draw.text((640, 490), "VERIFIED SEAL", fill=(180, 60, 60))

    if is_blurry:
        from PIL import ImageFilter
        img = img.filter(ImageFilter.GaussianBlur(radius=7))

    img.save(filepath, quality=85)
    return filepath

def compute_file_hash(filepath):
    h = hashlib.sha256()
    with open(filepath, 'rb') as f:
        while chunk := f.read(8192):
            h.update(chunk)
    return h.hexdigest()

def seed():
    print("Initializing MongoDB connection for seeding...")
    init_mongo_connection()

    print("Cleaning old demo seed data...")
    # Clear existing demo users
    UserDocument.objects(email__in=['student@lpu.in', 'officer@lpu.in', 'admin@lpu.in', 'student2@lpu.in']).delete()

    print("Creating demo accounts...")
    # 1. Student User
    student_user = UserDocument(
        email='student@lpu.in',
        password=make_password('StudentPass123'),
        full_name='Aarav Sharma',
        phone='+91 98765 43210',
        role='STUDENT',
        is_active=True,
    )
    student_user.save()

    # 2. Officer User
    officer_user = UserDocument(
        email='officer@lpu.in',
        password=make_password('OfficerPass123'),
        full_name='Dr. Vikram Singhal',
        phone='+91 98765 43211',
        role='OFFICER',
        is_active=True,
    )
    officer_user.save()

    # 3. Admin User
    admin_user = UserDocument(
        email='admin@lpu.in',
        password=make_password('AdminPass123'),
        full_name='Prof. Sunita Deshmukh',
        phone='+91 98765 43212',
        role='ADMIN',
        is_active=True,
    )
    admin_user.save()

    # 4. Secondary Student (for duplicate hash collision test)
    student2 = UserDocument(
        email='student2@lpu.in',
        password=make_password('StudentPass123'),
        full_name='Rohan Verma',
        phone='+91 98765 43213',
        role='STUDENT',
        is_active=True,
    ).save()

    print("Creating Student Profile and Application...")
    profile = StudentProfileDocument(
        user_id=str(student_user.id),
        dob='2005-06-15',
        gender='MALE',
        aadhaar_masked='•••• •••• 9842',
        category='OBC',
        family_income=450000.0,
        state='Punjab',
        city='Jalandhar',
        consent_given=True,
    ).save()

    app = ApplicationDocument(
        user_id=str(student_user.id),
        application_number='LPU-2026-9041',
        program='B.Tech Computer Science and Engineering',
        entrance_exam_name='LPUNEST',
        entrance_score=88.0,
        entrance_rank=1120,
        class_10_percentage=91.0,
        class_12_percentage=92.5,
        sports_tier='STATE',
        defense_category=False,
        orphan_or_single_girl=False,
        status='UNDER_VERIFICATION',
    ).save()

    print("Generating synthetic sample documents for demonstration...")
    media_dir = os.path.join(BASE_DIR, 'uploads', 'sample_docs')
    os.makedirs(media_dir, exist_ok=True)

    # 1. Clean 10th marksheet (Should Auto-Verify HIGH)
    clean_path = os.path.join(media_dir, 'sample_clean_10th.jpg')
    generate_sample_image(clean_path, [
        "Candidate Name: Aarav Sharma",
        "Roll Number: 2024-CBSE-882190",
        "Father's Name: Rajesh Sharma",
        "Date of Birth: 15-06-2005",
        "Total Marks: 455 / 500",
        "Percentage: 91.0%",
        "Result: PASS / DISTINCTION",
    ], is_blurry=False)
    clean_hash = compute_file_hash(clean_path)

    doc_clean = DocumentRecord(
        user_id=str(student_user.id),
        application_id=str(app.id),
        document_type='10TH_MARKSHEET',
        file_name='sample_clean_10th.jpg',
        file_path=clean_path,
        file_hash=clean_hash,
        file_size_bytes=os.path.getsize(clean_path),
        mime_type='image/jpeg',
        status='VERIFIED',
        overall_confidence=96.5,
        extracted_fields={
            'candidate_name': 'Aarav Sharma',
            'roll_number': '2024-CBSE-882190',
            'dob': '2005-06-15',
            'calculated_percentage': 91.0,
            'board_or_authority': 'CBSE',
            'passing_year': 2024,
        },
        per_field_confidence={
            'candidate_name': 0.98,
            'roll_number': 0.96,
            'percentage': 0.97,
            'dob': 0.95,
        },
        flags=[],
        ai_summary="All fields verified against application profile. Digital signature verified with DigiLocker.",
    ).save()

    # 2. Medium confidence document (Name discrepancy -> Enters Officer Queue)
    mismatch_path = os.path.join(media_dir, 'sample_mismatch_name_id.jpg')
    generate_sample_image(mismatch_path, [
        "Government of India - Identity Specimen",
        "Candidate Name: Dev Sharma", # Mismatches registered Aarav Sharma
        "ID Number: 9812 3341 9842",
        "DOB: 15-06-2005",
        "Address: Model Town, Jalandhar, Punjab",
    ], is_blurry=False)
    mismatch_hash = compute_file_hash(mismatch_path)

    doc_mismatch = DocumentRecord(
        user_id=str(student_user.id),
        application_id=str(app.id),
        document_type='ID_PROOF',
        file_name='sample_mismatch_name_id.jpg',
        file_path=mismatch_path,
        file_hash=mismatch_hash,
        file_size_bytes=os.path.getsize(mismatch_path),
        mime_type='image/jpeg',
        status='REVIEW',
        overall_confidence=64.0,
        extracted_fields={
            'candidate_name': 'Dev Sharma',
            'roll_number': '9812 3341 9842',
            'dob': '2005-06-15',
        },
        per_field_confidence={
            'candidate_name': 0.65,
            'roll_number': 0.90,
            'dob': 0.92,
        },
        flags=['NAME_MISMATCH'],
        ai_summary="Flagged for Officer Review: Extracted name 'Dev Sharma' does not match registered applicant name 'Aarav Sharma'.",
    ).save()

    # 3. Blurry Low Confidence Document (Auto-Rejected LOW)
    blurry_path = os.path.join(media_dir, 'sample_blurry_12th.jpg')
    generate_sample_image(blurry_path, [
        "Candidate Name: Unreadable",
        "Marksheet 12th Class 2024",
    ], is_blurry=True)
    blurry_hash = compute_file_hash(blurry_path)

    doc_blurry = DocumentRecord(
        user_id=str(student_user.id),
        application_id=str(app.id),
        document_type='12TH_MARKSHEET',
        file_name='sample_blurry_12th.jpg',
        file_path=blurry_path,
        file_hash=blurry_hash,
        file_size_bytes=os.path.getsize(blurry_path),
        mime_type='image/jpeg',
        status='REJECTED',
        overall_confidence=32.0,
        extracted_fields={'candidate_name': None, 'calculated_percentage': None},
        flags=['DOCUMENT_ILLEGIBLE_OR_BLURRY'],
        rejection_reason="The uploaded 12th marksheet scan is blurry and illegible. Please upload a clear 300 DPI flatbed or mobile scan.",
        ai_summary="Auto-rejected: Optical recognition confidence below 50% threshold due to severe image blur.",
    ).save()

    # 4. Duplicate Document (Used by Student 2 -> Duplicate detection demonstration)
    doc_duplicate = DocumentRecord(
        user_id=str(student2.id),
        application_id='LPU-2026-ROHN',
        document_type='CATEGORY_CERTIFICATE',
        file_name='duplicate_category_cert.jpg',
        file_path=clean_path,
        file_hash=clean_hash, # Exact same hash as Student 1's clean document!
        file_size_bytes=os.path.getsize(clean_path),
        mime_type='image/jpeg',
        status='REJECTED',
        overall_confidence=20.0,
        flags=['DUPLICATE_FILE_DETECTED_ACROSS_APPLICANTS'],
        rejection_reason="Integrity violation: Identical document hash was previously registered under another applicant profile.",
        ai_summary="Critical integrity violation: SHA-256 duplicate collision detected.",
    ).save()

    print("Configuring LPU Scholarship Rules Policy...")
    rule = ScholarshipRuleDocument.objects(version=1).first()
    if not rule:
        rule = ScholarshipRuleDocument(
            version=1,
            name='LPU Standard Multi-Factor Scholarship Policy 2026',
            description='Assumed sample policy, replace with official LPU rules.',
            is_active=True,
            max_scholarship_cap=60.0,
            entrance_slabs=[
                {'min_score': 90.0, 'max_score': 100.0, 'waiver': 50.0, 'label': 'Slab 1 (Top 10% Percentile)'},
                {'min_score': 80.0, 'max_score': 89.99, 'waiver': 40.0, 'label': 'Slab 2 (High Merit)'},
                {'min_score': 70.0, 'max_score': 79.99, 'waiver': 30.0, 'label': 'Slab 3 (Merit)'},
                {'min_score': 60.0, 'max_score': 69.99, 'waiver': 20.0, 'label': 'Slab 4 (Eligible)'},
            ],
            academic_12th_slabs=[
                {'min_percentage': 95.0, 'waiver_bonus': 15.0, 'label': 'Board Distinction (95%+)'},
                {'min_percentage': 90.0, 'waiver_bonus': 10.0, 'label': 'Board Honors (90% - 94.9%)'},
                {'min_percentage': 80.0, 'waiver_bonus': 5.0, 'label': 'Board First Class (80% - 89.9%)'},
            ],
            income_slabs=[
                {'max_income': 250000.0, 'waiver_bonus': 10.0, 'label': 'EWS / Low Income Assistance (≤ ₹2.5 Lakhs)'},
                {'max_income': 500000.0, 'waiver_bonus': 5.0, 'label': 'Middle Income Grant (≤ ₹5.0 Lakhs)'},
            ],
            sports_slabs=[
                {'tier': 'INTERNATIONAL', 'waiver_bonus': 25.0, 'label': 'International Sports / Cultural Medalist'},
                {'tier': 'NATIONAL', 'waiver_bonus': 15.0, 'label': 'National Sports / Cultural Participant/Medalist'},
                {'tier': 'STATE', 'waiver_bonus': 10.0, 'label': 'State Level Representation'},
                {'tier': 'DISTRICT', 'waiver_bonus': 5.0, 'label': 'District Level Winner'},
            ],
            special_category_bonuses={
                'defense_category': {'bonus': 5.0, 'label': 'Wards of Defense / Paramilitary Personnel'},
                'orphan_or_single_girl': {'bonus': 5.0, 'label': 'Single Girl Child / Orphan Empowerment'},
            }
        ).save()

    print("Computing initial deterministic scholarship for demo student...")
    calculate_scholarship(str(student_user.id), str(app.id))

    print("Seeding External Scholarship Schemes...")
    ExternalSchemeDocument.objects().delete()
    ExternalSchemeDocument(
        scheme_id='NSP-CENTRAL-SECTOR',
        name='Central Sector Scheme of Scholarships for College and University Students',
        provider='Ministry of Education, Government of India',
        description='National merit scholarship awarded to top 20th percentile students from higher secondary boards.',
        benefit_description='₹12,000 to ₹20,000 per annum direct bank transfer',
        min_marks_percentage=80.0,
        max_family_income=450000.0,
        eligible_categories=['ALL'],
        required_documents=['12th Marksheet', 'Income Certificate', 'Aadhaar Card'],
        apply_url='https://scholarships.gov.in',
        deadline='2026-10-31',
    ).save()

    ExternalSchemeDocument(
        scheme_id='RELIANCE-UG-SCHOLARSHIP',
        name='Reliance Foundation Undergraduate Scholarship',
        provider='Reliance Foundation',
        description='Prestigious scholarship for meritorious undergraduate students across all disciplines with focus on girls and first-generation learners.',
        benefit_description='Up to ₹2,00,000 over duration of degree program',
        min_marks_percentage=85.0,
        max_family_income=1500000.0,
        eligible_categories=['ALL'],
        required_documents=['12th Marksheet', 'Family Income Proof', 'Admission Letter'],
        apply_url='https://scholarships.reliancefoundation.org',
        deadline='2026-11-15',
    ).save()

    ExternalSchemeDocument(
        scheme_id='PUNJAB-POST-MATRIC',
        name='Punjab Dr. Ambedkar Post Matric Scholarship Scheme',
        provider='Department of Social Justice, Punjab Government',
        description='Full fee reimbursement for Scheduled Caste students residing in Punjab state.',
        benefit_description='100% Tuition + Maintenance Allowance',
        min_marks_percentage=50.0,
        max_family_income=250000.0,
        eligible_categories=['SC'],
        required_documents=['Caste Certificate', 'Punjab Domicile', 'Income Certificate'],
        apply_url='https://scholarships.punjab.gov.in',
        deadline='2026-12-31',
    ).save()

    print("Seeding Official Policy Documents for RAG Chatbot...")
    PolicyDocumentRecord.objects().delete()
    policy_doc = PolicyDocumentRecord(
        title='LPU Admission & Scholarship Guidelines 2026',
        category='SCHOLARSHIP',
        version='2026-v1',
        content_raw="""Lovely Professional University Admission and Scholarship Policy 2026.

Clause 1.1: General Eligibility for LPUNEST Scholarship
Scholarship at Lovely Professional University is awarded strictly based on transparent criteria. The primary entry entrance exam LPUNEST determines the core scholarship slab. Slab 1 requires an entrance score of 90 or higher and offers a 50% tuition fee waiver. Slab 2 requires scores between 80 and 89.9 and grants a 40% waiver. Slab 3 requires scores between 70 and 79.9 and provides a 30% waiver. Slab 4 requires scores between 60 and 69.9 and provides a 20% waiver.

Clause 2.1: Multi-Factor Merit Additions
In addition to the entrance test, candidates with exceptional academic performance in Class 12th board examinations qualify for supplementary merit bonuses: 95% or higher grants an additional 15% waiver; 90% to 94.9% grants 10%; and 80% to 89.9% grants 5%. Under no circumstances may institutional cumulative waivers exceed the 60% maximum cap.

Clause 3.1: Sports, Cultural, and Extracurricular Quotas
Candidates who have represented at the International level are entitled to an additional 25% waiver upon verification of federational certificates. National level medalists or participants qualify for a 15% waiver. State level participants receive a 10% waiver, and District level winners receive 5%. All sports certificates must be authenticated against recognized national sports associations.

Clause 4.1: Semester Retention and Renewal Criteria
To retain scholarship across subsequent semesters (Semesters 2 through 8), students must maintain a minimum Cumulative Grade Point Average (CGPA) of 7.5 for Slab 3, 8.0 for Slab 2, and 8.5 for Slab 1. Additionally, the student must maintain at least 75% class attendance and have no disciplinary reprimands or uncleared backlogs in the preceding academic session.

Clause 5.1: Document Verification and DigiLocker Standards
All applicants must submit authentic educational credentials. Verification is automated via DigiLocker PKI hash verification. If a document exhibits discrepancies in candidate name, date of birth, or arithmetic inconsistencies, it is automatically routed to an Admissions Verification Officer for human review. Unclear or blurry scans are rejected and must be re-uploaded within 14 business days.
""",
        chunks=[
            PolicyChunk(
                chunk_id='chunk_1',
                section='Clause 1.1: General Eligibility for LPUNEST Scholarship',
                text='Scholarship at Lovely Professional University is awarded strictly based on transparent criteria. The primary entry entrance exam LPUNEST determines the core scholarship slab. Slab 1 requires an entrance score of 90 or higher and offers a 50% tuition fee waiver. Slab 2 requires scores between 80 and 89.9 and grants a 40% waiver. Slab 3 requires scores between 70 and 79.9 and provides a 30% waiver. Slab 4 requires scores between 60 and 69.9 and provides a 20% waiver.',
                page=1,
            ),
            PolicyChunk(
                chunk_id='chunk_2',
                section='Clause 2.1: Multi-Factor Merit Additions',
                text='In addition to the entrance test, candidates with exceptional academic performance in Class 12th board examinations qualify for supplementary merit bonuses: 95% or higher grants an additional 15% waiver; 90% to 94.9% grants 10%; and 80% to 89.9% grants 5%. Under no circumstances may institutional cumulative waivers exceed the 60% maximum cap.',
                page=2,
            ),
            PolicyChunk(
                chunk_id='chunk_3',
                section='Clause 3.1: Sports and Extracurricular Quotas',
                text='Candidates who have represented at the International level are entitled to an additional 25% waiver upon verification of federational certificates. National level medalists or participants qualify for a 15% waiver. State level participants receive a 10% waiver, and District level winners receive 5%. All sports certificates must be authenticated against recognized national sports associations.',
                page=3,
            ),
            PolicyChunk(
                chunk_id='chunk_4',
                section='Clause 4.1: Semester Retention and Renewal Criteria',
                text='To retain scholarship across subsequent semesters (Semesters 2 through 8), students must maintain a minimum Cumulative Grade Point Average (CGPA) of 7.5 for Slab 3, 8.0 for Slab 2, and 8.5 for Slab 1. Additionally, the student must maintain at least 75% class attendance and have no disciplinary reprimands or uncleared backlogs in the preceding academic session.',
                page=4,
            ),
            PolicyChunk(
                chunk_id='chunk_5',
                section='Clause 5.1: Document Verification and DigiLocker Standards',
                text='All applicants must submit authentic educational credentials. Verification is automated via DigiLocker PKI hash verification. If a document exhibits discrepancies in candidate name, date of birth, or arithmetic inconsistencies, it is automatically routed to an Admissions Verification Officer for human review. Unclear or blurry scans are rejected and must be re-uploaded within 14 business days.',
                page=5,
            ),
        ]
    ).save()

    print("Writing initial audit logs...")
    AuditLogRecord(
        actor_id=str(admin_user.id),
        actor_role='ADMIN',
        actor_name='Prof. Sunita Deshmukh',
        action='SYSTEM_INITIALIZED',
        target_type='SYSTEM',
        target_id='INIT',
        details={'seed': True, 'timestamp': '2026-11-27'},
    ).save()

    print("\n=======================================================")
    print(" LPU MERIT360 SEED COMPLETED SUCCESSFULLY! ")
    print("=======================================================")
    print("Demo Logins:")
    print("1. Student:              student@lpu.in  / StudentPass123")
    print("2. Verification Officer: officer@lpu.in  / OfficerPass123")
    print("3. University Admin:     admin@lpu.in    / AdminPass123")
    print("Sample Documents Created for Demonstration:")
    print(f"- Clean 10th Marksheet:     {clean_path} (HIGH -> Auto-Verified)")
    print(f"- Name Mismatch ID Proof:   {mismatch_path} (MEDIUM -> Officer Review Queue)")
    print(f"- Blurry 12th Marksheet:    {blurry_path} (LOW -> Auto-Rejected)")
    print(f"- Duplicate Certificate:    {clean_path} (LOW -> Duplicate Hash Violation)")
    print("=======================================================\n")

if __name__ == '__main__':
    seed()
