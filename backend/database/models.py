import datetime
from mongoengine import (
    Document,
    EmbeddedDocument,
    StringField,
    FloatField,
    IntField,
    BooleanField,
    DateTimeField,
    DictField,
    ListField,
    EmbeddedDocumentField,
    ReferenceField,
    CASCADE,
)

class UserDocument(Document):
    meta = {
        'collection': 'users',
        'indexes': ['email', 'role'],
    }
    email = StringField(required=True, unique=True)
    password = StringField(required=True)
    full_name = StringField(required=True)
    phone = StringField(default='')
    role = StringField(required=True, choices=['STUDENT', 'OFFICER', 'ADMIN'], default='STUDENT')
    is_active = BooleanField(default=True)
    created_at = DateTimeField(default=datetime.datetime.utcnow)

    def to_dict(self):
        return {
            'id': str(self.id),
            'email': self.email,
            'full_name': self.full_name,
            'phone': self.phone,
            'role': self.role,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }

class StudentProfileDocument(Document):
    meta = {
        'collection': 'student_profiles',
        'indexes': ['user_id'],
    }
    user_id = StringField(required=True, unique=True)
    dob = StringField(default='')
    gender = StringField(choices=['MALE', 'FEMALE', 'OTHER'], default='MALE')
    aadhaar_masked = StringField(default='•••• •••• ••••')
    category = StringField(choices=['GENERAL', 'OBC', 'SC', 'ST', 'EWS'], default='GENERAL')
    family_income = FloatField(default=600000.0) # in INR / annum
    state = StringField(default='Punjab')
    city = StringField(default='Jalandhar')
    consent_given = BooleanField(default=True)
    created_at = DateTimeField(default=datetime.datetime.utcnow)

    def to_dict(self):
        return {
            'id': str(self.id),
            'user_id': self.user_id,
            'dob': self.dob,
            'gender': self.gender,
            'aadhaar_masked': self.aadhaar_masked,
            'category': self.category,
            'family_income': self.family_income,
            'state': self.state,
            'city': self.city,
            'consent_given': self.consent_given,
        }

class ApplicationDocument(Document):
    meta = {
        'collection': 'applications',
        'indexes': ['user_id', 'application_number', 'status'],
    }
    user_id = StringField(required=True, unique=True)
    application_number = StringField(required=True, unique=True)
    program = StringField(default='B.Tech Computer Science and Engineering')
    entrance_exam_name = StringField(choices=['LPUNEST', 'JEE_MAIN', 'CUET', 'NONE'], default='LPUNEST')
    entrance_score = FloatField(default=85.0) # score out of 100 or percentile
    entrance_rank = IntField(default=1250)
    class_10_percentage = FloatField(default=88.5)
    class_12_percentage = FloatField(default=91.0)
    sports_tier = StringField(choices=['NONE', 'DISTRICT', 'STATE', 'NATIONAL', 'INTERNATIONAL'], default='NONE')
    defense_category = BooleanField(default=False) # Ward of defense/paramilitary personnel
    orphan_or_single_girl = BooleanField(default=False)
    status = StringField(choices=['DRAFT', 'SUBMITTED', 'UNDER_VERIFICATION', 'VERIFIED', 'ACTION_REQUIRED'], default='SUBMITTED')
    submitted_at = DateTimeField(default=datetime.datetime.utcnow)
    updated_at = DateTimeField(default=datetime.datetime.utcnow)

    def to_dict(self):
        return {
            'id': str(self.id),
            'user_id': self.user_id,
            'application_number': self.application_number,
            'program': self.program,
            'entrance_exam_name': self.entrance_exam_name,
            'entrance_score': self.entrance_score,
            'entrance_rank': self.entrance_rank,
            'class_10_percentage': self.class_10_percentage,
            'class_12_percentage': self.class_12_percentage,
            'sports_tier': self.sports_tier,
            'defense_category': self.defense_category,
            'orphan_or_single_girl': self.orphan_or_single_girl,
            'status': self.status,
            'submitted_at': self.submitted_at.isoformat() if self.submitted_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
        }

class DocumentRecord(Document):
    meta = {
        'collection': 'documents',
        'indexes': ['user_id', 'document_type', 'file_hash', 'status'],
    }
    user_id = StringField(required=True)
    application_id = StringField(required=True)
    document_type = StringField(required=True, choices=[
        '10TH_MARKSHEET',
        '12TH_MARKSHEET',
        'ENTRANCE_SCORECARD',
        'ID_PROOF',
        'PASSPORT_PHOTO',
        'CATEGORY_CERTIFICATE',
        'INCOME_CERTIFICATE'
    ])
    file_name = StringField(required=True)
    file_path = StringField(required=True)
    file_hash = StringField(required=True) # SHA-256
    file_size_bytes = IntField(default=0)
    mime_type = StringField(default='image/jpeg')

    # Extraction signals from LangGraph
    extracted_fields = DictField(default=dict)
    per_field_confidence = DictField(default=dict)
    overall_confidence = FloatField(default=0.0) # 0 to 100

    # Verification Routing Status
    status = StringField(required=True, choices=['PENDING', 'PROCESSING', 'VERIFIED', 'REVIEW', 'REJECTED'], default='PENDING')
    flags = ListField(StringField(), default=list) # e.g. ["NAME_MISMATCH", "MATH_INCONSISTENT"]
    ai_summary = StringField(default='') # AI-written summary of what looks wrong
    rejection_reason = StringField(default='')

    # Human Reviewer details
    reviewer_id = StringField(default='')
    reviewer_name = StringField(default='')
    reviewer_remarks = StringField(default='')
    reviewed_at = DateTimeField()

    created_at = DateTimeField(default=datetime.datetime.utcnow)
    updated_at = DateTimeField(default=datetime.datetime.utcnow)

    def to_dict(self):
        doc_type_labels = {
            '10TH_MARKSHEET': 'Class 10th Marksheet',
            '12TH_MARKSHEET': 'Class 12th Marksheet',
            'ENTRANCE_SCORECARD': 'Entrance Exam Scorecard',
            'ID_PROOF': 'Government ID Proof (Aadhaar/Passport)',
            'PASSPORT_PHOTO': 'Passport Sized Photograph',
            'CATEGORY_CERTIFICATE': 'Category / Caste Certificate',
            'INCOME_CERTIFICATE': 'Family Income Certificate',
        }
        return {
            'id': str(self.id),
            'user_id': self.user_id,
            'application_id': self.application_id,
            'document_type': self.document_type,
            'document_type_display': doc_type_labels.get(self.document_type, self.document_type),
            'file_name': self.file_name,
            'file_path': self.file_path,
            'file_hash': self.file_hash,
            'file_size_bytes': self.file_size_bytes,
            'mime_type': self.mime_type,
            'extracted_fields': self.extracted_fields,
            'per_field_confidence': self.per_field_confidence,
            'overall_confidence': self.overall_confidence,
            'status': self.status,
            'flags': self.flags,
            'ai_summary': self.ai_summary,
            'rejection_reason': self.rejection_reason,
            'reviewer_id': self.reviewer_id,
            'reviewer_name': self.reviewer_name,
            'reviewer_remarks': self.reviewer_remarks,
            'reviewed_at': self.reviewed_at.isoformat() if self.reviewed_at else None,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
        }

class VerificationRunRecord(Document):
    meta = {
        'collection': 'verification_runs',
        'indexes': ['document_id', 'route'],
    }
    document_id = StringField(required=True)
    user_id = StringField(required=True)
    graph_nodes_executed = ListField(StringField(), default=list)
    steps_summary = DictField(default=dict)
    integrity_report = DictField(default=dict)
    authenticity_result = DictField(default=dict)
    face_match_result = DictField(default=dict)
    final_score = FloatField(default=0.0)
    route = StringField(choices=['AUTO_VERIFIED', 'OFFICER_QUEUE', 'AUTO_REJECTED'], default='OFFICER_QUEUE')
    decided_by = StringField(default='LANGGRAPH_PIPELINE')
    completed_at = DateTimeField(default=datetime.datetime.utcnow)

    def to_dict(self):
        return {
            'id': str(self.id),
            'document_id': self.document_id,
            'user_id': self.user_id,
            'graph_nodes_executed': self.graph_nodes_executed,
            'steps_summary': self.steps_summary,
            'integrity_report': self.integrity_report,
            'authenticity_result': self.authenticity_result,
            'face_match_result': self.face_match_result,
            'final_score': self.final_score,
            'route': self.route,
            'decided_by': self.decided_by,
            'completed_at': self.completed_at.isoformat() if self.completed_at else None,
        }

class ScholarshipRuleDocument(Document):
    meta = {
        'collection': 'scholarship_rules',
        'indexes': ['version', 'is_active'],
    }
    version = IntField(required=True, unique=True, default=1)
    name = StringField(required=True, default='LPU Standard Multi-Factor Scholarship Policy 2026')
    description = StringField(default='Assumed sample policy, replace with official LPU rules.')
    is_active = BooleanField(default=True)
    max_scholarship_cap = FloatField(default=60.0) # Maximum permissible tuition fee waiver %

    # Configurable slabs for each factor
    entrance_slabs = ListField(DictField(), default=list)
    academic_12th_slabs = ListField(DictField(), default=list)
    income_slabs = ListField(DictField(), default=list)
    sports_slabs = ListField(DictField(), default=list)
    special_category_bonuses = DictField(default=dict)

    updated_by = StringField(default='SYSTEM')
    updated_at = DateTimeField(default=datetime.datetime.utcnow)

    def to_dict(self):
        return {
            'id': str(self.id),
            'version': self.version,
            'name': self.name,
            'description': self.description,
            'is_active': self.is_active,
            'max_scholarship_cap': self.max_scholarship_cap,
            'entrance_slabs': self.entrance_slabs,
            'academic_12th_slabs': self.academic_12th_slabs,
            'income_slabs': self.income_slabs,
            'sports_slabs': self.sports_slabs,
            'special_category_bonuses': self.special_category_bonuses,
            'updated_by': self.updated_by,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
        }

class ScholarshipResultRecord(Document):
    meta = {
        'collection': 'scholarship_results',
        'indexes': ['user_id', 'application_id'],
    }
    user_id = StringField(required=True)
    application_id = StringField(required=True)
    rules_version = IntField(default=1)
    inputs_snapshot = DictField(default=dict)

    # Strictly calculated by deterministic engine
    final_percentage = FloatField(required=True)
    calculated_breakdown = ListField(DictField(), default=list)

    # Plain-language AI explanation
    explanation_text = StringField(default='')

    created_at = DateTimeField(default=datetime.datetime.utcnow)

    def to_dict(self):
        return {
            'id': str(self.id),
            'user_id': self.user_id,
            'application_id': self.application_id,
            'rules_version': self.rules_version,
            'inputs_snapshot': self.inputs_snapshot,
            'final_percentage': self.final_percentage,
            'calculated_breakdown': self.calculated_breakdown,
            'explanation_text': self.explanation_text,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }

class ExternalSchemeDocument(Document):
    meta = {
        'collection': 'external_schemes',
        'indexes': ['scheme_id', 'provider'],
    }
    scheme_id = StringField(required=True, unique=True)
    name = StringField(required=True)
    provider = StringField(required=True) # e.g. "Ministry of Electronics & IT", "Reliance Foundation", "Punjab State"
    description = StringField(default='')
    benefit_description = StringField(default='₹50,000 per annum + laptop grant')
    min_marks_percentage = FloatField(default=75.0)
    max_family_income = FloatField(default=800000.0)
    eligible_categories = ListField(StringField(), default=list) # ["SC", "ST", "OBC", "EWS", "ALL"]
    required_documents = ListField(StringField(), default=list)
    apply_url = StringField(default='https://scholarships.gov.in')
    deadline = StringField(default='2026-12-31')

    def to_dict(self):
        return {
            'id': str(self.id),
            'scheme_id': self.scheme_id,
            'name': self.name,
            'provider': self.provider,
            'description': self.description,
            'benefit_description': self.benefit_description,
            'min_marks_percentage': self.min_marks_percentage,
            'max_family_income': self.max_family_income,
            'eligible_categories': self.eligible_categories,
            'required_documents': self.required_documents,
            'apply_url': self.apply_url,
            'deadline': self.deadline,
        }

class PolicyChunk(EmbeddedDocument):
    chunk_id = StringField(required=True)
    text = StringField(required=True)
    section = StringField(default='')
    page = IntField(default=1)
    embedding = ListField(FloatField(), default=list)

class PolicyDocumentRecord(Document):
    meta = {
        'collection': 'policy_documents',
        'indexes': ['title', 'category'],
    }
    title = StringField(required=True)
    category = StringField(choices=['SCHOLARSHIP', 'ADMISSION', 'EXAM_POLICY', 'SPORTS_POLICY'], default='SCHOLARSHIP')
    version = StringField(default='2026-v1')
    content_raw = StringField(default='')
    chunks = ListField(EmbeddedDocumentField(PolicyChunk), default=list)
    uploaded_at = DateTimeField(default=datetime.datetime.utcnow)

    def to_dict(self):
        return {
            'id': str(self.id),
            'title': self.title,
            'category': self.category,
            'version': self.version,
            'chunks_count': len(self.chunks),
            'has_embeddings': any(bool(c.embedding) for c in self.chunks),
            'content_preview': (self.content_raw[:240] + '...') if len(self.content_raw or '') > 240 else (self.content_raw or ''),
            'uploaded_at': self.uploaded_at.isoformat() if self.uploaded_at else None,
        }

class ChatSessionDocument(Document):
    meta = {
        'collection': 'chat_sessions',
        'indexes': ['user_id', 'created_at'],
    }
    user_id = StringField(required=True)
    language = StringField(choices=['en', 'hi', 'pa'], default='en')
    messages = ListField(DictField(), default=list)
    created_at = DateTimeField(default=datetime.datetime.utcnow)
    updated_at = DateTimeField(default=datetime.datetime.utcnow)

    def to_dict(self):
        return {
            'id': str(self.id),
            'user_id': self.user_id,
            'language': self.language,
            'messages': self.messages,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }

class NotificationRecord(Document):
    meta = {
        'collection': 'notifications',
        'indexes': ['user_id', 'is_read', 'created_at'],
    }
    user_id = StringField(required=True)
    title = StringField(required=True)
    message = StringField(required=True)
    type = StringField(choices=['SUCCESS', 'WARNING', 'ERROR', 'INFO'], default='INFO')
    is_read = BooleanField(default=False)
    created_at = DateTimeField(default=datetime.datetime.utcnow)

    def to_dict(self):
        return {
            'id': str(self.id),
            'user_id': self.user_id,
            'title': self.title,
            'message': self.message,
            'type': self.type,
            'is_read': self.is_read,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }

class AuditLogRecord(Document):
    meta = {
        'collection': 'audit_logs',
        'indexes': ['actor_id', 'action', 'timestamp'],
    }
    actor_id = StringField(required=True)
    actor_role = StringField(required=True)
    actor_name = StringField(default='')
    action = StringField(required=True) # e.g. "DOCUMENT_UPLOAD", "AI_VERIFICATION_COMPLETE", "OFFICER_APPROVAL", "RULE_UPDATED"
    target_type = StringField(default='')
    target_id = StringField(default='')
    details = DictField(default=dict)
    ip_address = StringField(default='127.0.0.1')
    timestamp = DateTimeField(default=datetime.datetime.utcnow)

    def to_dict(self):
        return {
            'id': str(self.id),
            'actor_id': self.actor_id,
            'actor_role': self.actor_role,
            'actor_name': self.actor_name,
            'action': self.action,
            'target_type': self.target_type,
            'target_id': self.target_id,
            'details': self.details,
            'ip_address': self.ip_address,
            'timestamp': self.timestamp.isoformat() if self.timestamp else None,
        }
