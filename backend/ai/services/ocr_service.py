import os
import re
import logging
from PIL import Image
import numpy as np

logger = logging.getLogger(__name__)

# Check if cv2 is available
try:
    import cv2
    CV2_AVAILABLE = True
except ImportError:
    CV2_AVAILABLE = False

try:
    import pytesseract
    TESSERACT_AVAILABLE = True
except ImportError:
    TESSERACT_AVAILABLE = False

def preprocess_image(file_path):
    """Deskew, denoise, and enhance contrast of document image"""
    if not os.path.exists(file_path):
        return None

    try:
        # Load using PIL
        pil_img = Image.open(file_path)

        if CV2_AVAILABLE:
            # Convert to OpenCV format
            img = np.array(pil_img)
            if len(img.shape) == 3:
                gray = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)
            else:
                gray = img

            # Adaptive thresholding and contrast normalization
            norm_img = cv2.normalize(gray, None, alpha=0, beta=255, norm_type=cv2.NORM_MINMAX)
            processed_pil = Image.fromarray(norm_img)
            return processed_pil
        return pil_img
    except Exception as e:
        logger.warning(f"Error during image preprocessing: {e}")
        try:
            return Image.open(file_path)
        except Exception:
            return None

def extract_text_local_ocr(file_path):
    """Extract raw text using PyTesseract if binary exists, or fallback"""
    if not os.path.exists(file_path):
        return ""

    if TESSERACT_AVAILABLE:
        try:
            img = Image.open(file_path)
            text = pytesseract.image_to_string(img)
            if text and len(text.strip()) > 10:
                return text
        except Exception as e:
            logger.debug(f"Local Tesseract OCR skipped or not found in PATH: {e}")

    return ""
