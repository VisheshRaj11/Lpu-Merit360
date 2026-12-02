import React, { useState, useEffect } from 'react';
import { api } from '../../context/AuthContext';
import {
  FileText,
  ExternalLink,
  AlertTriangle,
  Loader2,
  CheckCircle2,
  ShieldCheck
} from 'lucide-react';
import { Badge } from '../ui/Badge';

export const DocumentFileViewer = ({ docId, fileName, mimeType, className = '' }) => {
  const [blobUrl, setBlobUrl] = useState(null);
  const [resolvedType, setResolvedType] = useState(mimeType || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!docId) return;
    let active = true;
    let objectUrl = null;

    const loadFile = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/documents/${docId}/file/`, {
          responseType: 'blob',
        });
        if (!active) return;
        const type = res.data.type || mimeType || '';
        setResolvedType(type);
        objectUrl = URL.createObjectURL(res.data);
        setBlobUrl(objectUrl);
      } catch (err) {
        if (!active) return;
        console.error('Document file preview error:', err);
        setError('Original file preview is not available on disk.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadFile();

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [docId, mimeType]);

  const isPdf =
    (resolvedType && resolvedType.toLowerCase().includes('pdf')) ||
    (fileName && fileName.toLowerCase().endsWith('.pdf'));

  return (
    <div className={`w-full bg-[#08090C] rounded-xl border border-white/10 overflow-hidden flex flex-col ${className}`}>
      {/* Toolbar */}
      <div className="px-3.5 py-2 bg-[#12141A] border-b border-white/10 flex items-center justify-between text-xs text-neutral-300">
        <span className="truncate font-medium max-w-[75%]">{fileName || 'Uploaded Document'}</span>
        {blobUrl && (
          <a
            href={blobUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FF5722] hover:underline shrink-0"
          >
            <span>Open Full View</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>

      {/* Preview Body */}
      <div className="flex-1 min-h-[320px] sm:min-h-[420px] flex items-center justify-center p-3 relative">
        {loading ? (
          <div className="flex flex-col items-center gap-2.5 text-neutral-400">
            <Loader2 className="w-7 h-7 text-[#FF5722] animate-spin" />
            <span className="text-xs">Loading uploaded file preview...</span>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-2 text-center p-6 max-w-xs">
            <AlertTriangle className="w-8 h-8 text-amber-400" />
            <p className="text-xs text-neutral-300 font-medium">{error}</p>
            <p className="text-[11px] text-neutral-500">
              Demo seed files or ephemeral disk records may require re-uploading a local document.
            </p>
          </div>
        ) : isPdf ? (
          <iframe
            src={blobUrl}
            title={fileName || 'Document PDF Preview'}
            className="w-full h-[420px] sm:h-[500px] rounded-lg bg-white"
          />
        ) : (
          <img
            src={blobUrl}
            alt={fileName || 'Uploaded document scan'}
            className="max-h-[480px] w-auto max-w-full object-contain rounded-lg shadow-lg border border-white/10"
          />
        )}
      </div>
    </div>
  );
};

export const ExtractedInfoGrid = ({ doc }) => {
  if (!doc) return null;
  const fields = doc.extracted_fields || {};
  const perField = doc.per_field_confidence || {};
  const metrics = fields.document_metrics || {};
  const scoring = fields._scoring_breakdown || {};

  const displayItems = [
    { label: 'Detected Document Category', value: fields.detected_document_type, badge: fields.matches_selected_type === false ? 'Mismatch' : null },
    { label: 'Candidate Name', value: fields.candidate_name, conf: perField.candidate_name },
    { label: 'Father / Guardian Name', value: fields.father_name },
    { label: 'Roll Number', value: fields.roll_number, conf: perField.document_number },
    { label: 'Document / ID Number', value: fields.document_number && fields.document_number !== fields.roll_number ? fields.document_number : null, conf: perField.document_number },
    { label: 'ID Type', value: fields.id_type },
    { label: 'Issuing Board / Authority', value: fields.board_or_authority, conf: perField.authority },
    { label: 'Passing / Issue Year', value: fields.passing_year },
    { label: 'Date of Birth', value: fields.dob },
    { label: 'Marks Obtained', value: fields.total_marks_obtained != null && fields.maximum_marks != null ? `${fields.total_marks_obtained} / ${fields.maximum_marks}` : fields.total_marks_obtained },
    { label: 'Calculated Percentage', value: fields.calculated_percentage != null ? `${fields.calculated_percentage}%` : null, highlight: true, conf: perField.primary_metric },
    { label: 'Entrance Exam Score', value: fields.entrance_score },
    { label: 'All India Rank', value: fields.entrance_rank },
    { label: 'Annual Family Income', value: fields.annual_family_income != null ? `₹${Number(fields.annual_family_income).toLocaleString('en-IN')}` : null, highlight: true },
    { label: 'Social Category', value: fields.social_category },
  ].filter((item) => item.value !== null && item.value !== undefined && String(item.value).trim() !== '');

  return (
    <div className="flex flex-col gap-4">
      {/* Extracted Structured Fields */}
      <div className="border border-white/10 rounded-xl overflow-hidden bg-[#12141A]">
        <div className="px-3.5 py-2.5 bg-white/5 border-b border-white/10 flex items-center justify-between text-xs">
          <span className="font-semibold text-neutral-200 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-[#FF5722]" /> Extracted Document Information
          </span>
          {metrics.extraction_engine && (
            <span className="text-[10px] font-mono text-neutral-400">
              Engine: {metrics.extraction_engine}
            </span>
          )}
        </div>

        {displayItems.length === 0 ? (
          <div className="p-4 text-xs text-neutral-400 text-center">
            No structured text fields could be extracted from this upload.
          </div>
        ) : (
          <div className="divide-y divide-white/5 text-xs max-h-[280px] section-scroll">
            {displayItems.map((item, idx) => (
              <div key={idx} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                <span className="text-neutral-400">{item.label}</span>
                <div className="flex items-center gap-2 text-right">
                  <span className={`font-medium ${item.highlight ? 'text-emerald-400 font-bold' : 'text-neutral-100'}`}>
                    {item.value}
                  </span>
                  {item.badge && (
                    <Badge variant="rejected" size="sm">{item.badge}</Badge>
                  )}
                  {typeof item.conf === 'number' && item.conf > 0 && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/5 text-neutral-400">
                      {Math.round(item.conf * 100)}%
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Subjects table if extracted on a marksheet */}
      {Array.isArray(fields.subjects) && fields.subjects.length > 0 && (
        <div className="border border-white/10 rounded-xl overflow-hidden bg-[#12141A]">
          <div className="px-3.5 py-2 bg-white/5 border-b border-white/10 text-xs font-semibold text-neutral-300">
            Detected Subjects & Marks
          </div>
          <div className="divide-y divide-white/5 text-xs max-h-[180px] section-scroll">
            {fields.subjects.map((sub, idx) => (
              <div key={idx} className="px-3.5 py-2 flex justify-between text-neutral-300">
                <span>{sub.subject}</span>
                <span className="font-mono font-semibold text-neutral-100">{sub.marks}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Extraction Notes */}
      {fields.extraction_notes && (
        <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-neutral-300 leading-relaxed">
          <span className="font-semibold text-neutral-200 block mb-0.5">Document Inspection Notes:</span>
          {fields.extraction_notes}
        </div>
      )}

      {/* Multi-Signal Confidence Score Audit Breakdown */}
      {scoring && typeof scoring.final_score === 'number' && (
        <div className="p-3.5 rounded-xl bg-[#12141A] border border-white/10 flex flex-col gap-2 text-xs">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <span className="font-semibold text-neutral-200 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Multi-Signal Score Breakdown
            </span>
            <span className="font-bold text-[#FF5722]">{scoring.final_score}%</span>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] text-neutral-400">
            <div className="flex justify-between">
              <span>Visual Quality (20):</span>
              <span className="text-neutral-200 font-mono">{scoring.visual_quality_pts}</span>
            </div>
            <div className="flex justify-between">
              <span>Field Completeness (25):</span>
              <span className="text-neutral-200 font-mono">{scoring.extraction_completeness_pts}</span>
            </div>
            <div className="flex justify-between">
              <span>Cross-Validation (25):</span>
              <span className="text-neutral-200 font-mono">{scoring.cross_validation_pts}</span>
            </div>
            <div className="flex justify-between">
              <span>Integrity / Face (15):</span>
              <span className="text-neutral-200 font-mono">{scoring.integrity_biometric_pts}</span>
            </div>
            <div className="flex justify-between">
              <span>Authenticity / Type (15):</span>
              <span className="text-neutral-200 font-mono">{scoring.authenticity_type_pts}</span>
            </div>
            {scoring.penalties > 0 && (
              <div className="flex justify-between text-rose-400">
                <span>Flag Penalties:</span>
                <span className="font-mono">-{scoring.penalties}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Technical File Metrics */}
      {metrics && (metrics.sharpness_variance > 0 || metrics.width > 0 || metrics.file_size_kb > 0) && (
        <div className="flex flex-wrap gap-2 text-[11px] text-neutral-400">
          {metrics.file_format && (
            <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10 uppercase">
              Format: {metrics.file_format}
            </span>
          )}
          {metrics.width > 0 && (
            <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10">
              {metrics.width} × {metrics.height} px
            </span>
          )}
          {metrics.sharpness_variance > 0 && (
            <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10">
              Sharpness: {metrics.sharpness_variance}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
