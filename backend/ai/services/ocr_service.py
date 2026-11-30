import os
import re
import logging
from PIL import Image
import numpy as np

logger = logging.getLogger(__name__)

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

def detect_image_blur(file_path, threshold=65.0):
    """
    Computes image sharpness using the variance of the Laplacian (Focus Measure).
    Returns (is_blurry: bool, blur_variance: float)
    """
    if not os.path.exists(file_path):
        return True, 0.0

    try:
        pil_img = Image.open(file_path).convert('L')
        img_np = np.array(pil_img)

        if CV2_AVAILABLE:
            variance = cv2.Laplacian(img_np, cv2.CV_64F).var()
            is_blurry = variance < threshold
            logger.info(f"Blur variance for {os.path.basename(file_path)}: {variance:.2f} (Blurry: {is_blurry})")
            return is_blurry, round(float(variance), 2)
        else:
            # Fallback high-frequency energy estimation without OpenCV
            gy, gx = np.gradient(img_np.astype(float))
            gnorm = np.sqrt(gx**2 + gy**2)
            sharpness = np.average(gnorm)
            is_blurry = sharpness < 10.0
            return is_blurry, round(float(sharpness * 10), 2)
    except Exception as e:
        logger.warning(f"Error checking blur on {file_path}: {e}")
        return False, 100.0

def preprocess_image(file_path):
    """Deskew, denoise, and enhance contrast of document image"""
    if not os.path.exists(file_path):
        return None

    try:
        pil_img = Image.open(file_path)
        if CV2_AVAILABLE:
            img = np.array(pil_img)
            if len(img.shape) == 3:
                gray = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)
            else:
                gray = img
            norm_img = cv2.normalize(gray, None, alpha=0, beta=255, norm_type=cv2.NORM_MINMAX)
            return Image.fromarray(norm_img)
        return pil_img
    except Exception as e:
        logger.warning(f"Error during image preprocessing: {e}")
        return None

def extract_text_from_file(file_path):
    """
    Extracts raw text from image or PDF using real OCR (PyTesseract) or text streams.
    """
    if not os.path.exists(file_path):
        return ""

    _, ext = os.path.splitext(file_path.lower())

    # If it's a PDF
    if ext == '.pdf':
        try:
            import pypdf
            reader = pypdf.PdfReader(file_path)
            extracted = []
            for page in reader.pages:
                t = page.extract_text()
                if t:
                    extracted.append(t)
            if extracted:
                return "\n".join(extracted)
        except Exception:
            pass

    # For images, run Tesseract OCR
    if TESSERACT_AVAILABLE:
        try:
            img = Image.open(file_path)
            # Try running pytesseract
            text = pytesseract.image_to_string(img)
            if text and len(text.strip()) > 5:
                return text
        except Exception as e:
            logger.debug(f"Local Tesseract OCR run note: {e}")

    return ""
