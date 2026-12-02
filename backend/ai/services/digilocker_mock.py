import hashlib
import logging

logger = logging.getLogger(__name__)


class DigiLockerAuthenticityService:
    """
    Simulated DigiLocker & National Academic Depository (NAD) Certificate Verification Interface.
    Clearly labeled as a simulated service for verification pipeline auditing.
    """
    @staticmethod
    def verify_authenticity(doc_type, roll_number, candidate_name, file_hash, document_number=None):
        if doc_type == 'PASSPORT_PHOTO':
            return {
                'verified': True,
                'simulated': True,
                'authority': 'Biometric Portrait Check (NAD Exempt)',
                'digital_signature_valid': True,
                'matched_record': None,
                'remarks': 'Simulated check: Passport photographs do not require DigiLocker PKI lookup.',
                'status_code': 'NOT_APPLICABLE_PHOTO',
            }

        identifier = (roll_number or document_number or '').strip()
        if not identifier or identifier.upper() == 'UNREADABLE':
            return {
                'verified': False,
                'simulated': True,
                'authority': 'National Academic Depository (NAD / DigiLocker - Simulated)',
                'digital_signature_valid': False,
                'matched_record': None,
                'remarks': 'Simulated DigiLocker lookup failed: Document lacks an identifiable roll number, registration code, or ID number.',
                'status_code': 'MISSING_IDENTIFIER',
            }

        cert_id = f"DL-{hashlib.sha256((identifier + file_hash).encode()).hexdigest()[:12].upper()}"

        return {
            'verified': True,
            'simulated': True,
            'authority': 'National Academic Depository (NAD / DigiLocker - Simulated)',
            'digital_signature_valid': True,
            'matched_record': {
                'certificate_id': cert_id,
                'identifier': identifier,
                'issued_to': candidate_name or 'Registered Applicant',
                'issuing_body': 'UIDAI / Issuing Authority' if doc_type == 'ID_PROOF' else 'Central / State Examination Board',
                'record_hash': file_hash[:16],
            },
            'remarks': 'Simulated DigiLocker PKI verification matched identifier format and SHA-256 signature.',
            'status_code': 'SUCCESS_VERIFIED',
        }
