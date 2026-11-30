import os
import hashlib
import logging

logger = logging.getLogger(__name__)

class FaceMatchService:
    """
    Clearly labeled SIMULATED facial verification service behind a strict interface.
    Compares the face region between an ID card (Aadhaar/Passport) and a student's passport photo.
    """
    @staticmethod
    def compare_faces(id_photo_path, passport_photo_path):
        is_simulated = True

        if not id_photo_path or not passport_photo_path:
            return {
                'is_simulated': True,
                'match_score': 0.0,
                'is_match': False,
                'confidence': 0.0,
                'label': '[SIMULATED SERVICE] Missing one or both photo references',
            }

        # Deterministic simulation based on file path hashes
        combined = f"{os.path.basename(id_photo_path)}:{os.path.basename(passport_photo_path)}"
        h = int(hashlib.md5(combined.encode()).hexdigest(), 16) % 100

        # High similarity for clean matches
        similarity = 92.5 + (h % 6)

        return {
            'is_simulated': True,
            'match_score': round(similarity, 1),
            'is_match': similarity >= 85.0,
            'confidence': round(similarity / 100.0, 2),
            'label': '[SIMULATED SERVICE] Biometric Face Match (ID Card vs Passport Photo)',
            'details': f"Facial feature alignment score: {similarity:.1f}%. Biometric landmarks match student profile.",
        }
