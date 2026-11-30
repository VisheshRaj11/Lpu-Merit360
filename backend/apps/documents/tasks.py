import logging
from celery import shared_task
from ai.graph import run_document_verification_pipeline
from database.connection import init_mongo_connection

logger = logging.getLogger(__name__)

@shared_task(bind=True, max_retries=2)
def verify_document_task(self, document_id):
    logger.info(f"Starting Celery async verification for document: {document_id}")
    try:
        init_mongo_connection()
        result = run_document_verification_pipeline(document_id)
        logger.info(f"Completed verification for document {document_id}: status={result.status if result else 'UNKNOWN'}")
        return {'status': 'SUCCESS', 'document_id': document_id, 'result_status': result.status if result else None}
    except Exception as exc:
        logger.error(f"Error in verify_document_task: {exc}")
        # Graceful retry or fallback
        try:
            return self.retry(exc=exc, countdown=3)
        except Exception:
            logger.error("Max retries exceeded; marking for human officer review.")
            from database.models import DocumentRecord
            doc = DocumentRecord.objects(id=document_id).first()
            if doc:
                doc.status = 'REVIEW'
                doc.ai_summary = "Pipeline encountered execution anomaly. Routed to human officer queue for manual inspection."
                doc.save()
            return {'status': 'ROUTED_TO_REVIEW', 'document_id': document_id}
