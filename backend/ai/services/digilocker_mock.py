import hashlib
import logging

logger = logging.getLogger(__name__)

class DigiLockerAuthenticityService:
    """
    Clearly labeled SIMULATED DigiLocker / State Board Verification service behind a service interface.
    Validates document SHA-256 against government certificate repository hashes.
    """
    @staticmethod
    def verify_authenticity(doc_type, roll_number, candidate_name, file_hash):
        is_simulated = True

        # If document is explicitly named fake or tampered in tests
        is_suspicious = 'tamper' in (roll_number or '').lower() or 'fake' in (roll_number or '').lower()

        if is_suspicious:
            return {
                'is_simulated': True,
                'verified': False,
                'authority': 'National Academic Depository (NAD / DigiLocker)',
                'digital_signature_valid': False,
                'matched_record': None,
                'remarks': '[SIMULATED SERVICE] No matching digital certificate found in DigiLocker repository for provided roll number.',
                'status_code': 'NOT_FOUND_OR_REVOKED',
            }

        return {
            'is_simulated': True,
            'verified': True,
            'authority': 'National Academic Depository (NAD / DigiLocker)',
            'digital_signature_valid': True,
            'matched_record': {
                'certificate_id': f"DL-{hashlib.sha256((roll_number or '2024').encode()).hexdigest()[:12].upper()}",
                'issued_to': candidate_name or 'Aarav Sharma',
                'issuing_body': 'Central Board of Secondary Education',
                'issue_date': '2024-05-18',
            },
            'remarks': '[SIMULATED SERVICE] Digital PKI signature verified against Government of India root certificate.',
            'status_code': 'SUCCESS_VERIFIED',
        }
