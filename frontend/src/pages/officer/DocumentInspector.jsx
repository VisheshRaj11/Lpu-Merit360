import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowLeft,
  Loader2
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { ConfidenceMeter } from '../../components/ui/ConfidenceMeter';
import { LoadingPanel } from '../../components/ui/Spinner';
import { DocumentFileViewer, ExtractedInfoGrid } from '../../components/common/DocumentPreview';

export const DocumentInspector = () => {
  const { docId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [document, setDocument] = useState(null);
  const [loading, setLoading] = useState(true);
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchDoc = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/documents/${docId}/`);
        setDocument(res.data);
      } catch (err) {
        console.error(err);
        toast.error('Sync Error', 'Could not load document inspection details.');
      } finally {
        setLoading(false);
      }
    };
    fetchDoc();
  }, [docId]);

  const handleDecision = async (action) => {
    if (!remarks.trim()) {
      toast.warning('Remarks Required', 'Please enter officer evaluation remarks before confirming.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post(`/verification/review/${docId}/`, {
        action: action,
        remarks: remarks.trim(),
      });

      toast.success(
        action === 'APPROVE' ? 'Document Approved' : 'Document Rejected',
        `Document has been marked as ${action === 'APPROVE' ? 'VERIFIED' : 'REJECTED'}.`
      );
      navigate('/officer/queue');
    } catch (err) {
      console.error(err);
      toast.error('Action Failed', err.response?.data?.detail || 'Failed to submit officer decision.');
    } finally {
      setSubmitting(false);
    }
  };

  const isNameMismatched = document?.flags?.includes('NAME_MISMATCH');
  const isDobMismatched = document?.flags?.includes('DOB_MISMATCH');
  const isMarksMismatched = document?.flags?.includes('MARKS_MISMATCH_WITH_APPLICATION');

  const extracted = document?.extracted_fields || {};

  return (
    <div className="max-w-7xl mx-auto py-4 flex flex-col gap-6">
      {/* Top Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
        <button
          onClick={() => navigate('/officer/queue')}
          className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Review Queue
        </button>

        <div className="flex items-center gap-2">
          <span className="text-xs text-neutral-400 font-mono">Doc ID: {docId}</span>
          <Badge
            variant={
              document?.status === 'VERIFIED'
                ? 'verified'
                : document?.status === 'REVIEW'
                ? 'review'
                : 'rejected'
            }
          >
            {document?.status || 'LOADING'}
          </Badge>
        </div>
      </div>

      {loading ? (
        <LoadingPanel
          title="Loading Document & Verification Signals..."
          subtitle="Retrieving original uploaded file, OCR extractions, and multi-agent audit trail."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Real Uploaded File Preview */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            <Card className="flex flex-col gap-3 p-4">
              <div className="flex items-center justify-between text-xs text-neutral-400 border-b border-white/10 pb-2">
                <span className="font-semibold text-neutral-200">{document?.document_type_display}</span>
                <span className="font-mono">SHA: {document?.file_hash?.substring(0, 12)}...</span>
              </div>

              {document?.flags && document.flags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {document.flags.map((flag, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-[10px] font-semibold text-amber-300"
                    >
                      <AlertTriangle className="w-3 h-3" /> {flag}
                    </span>
                  ))}
                </div>
              )}

              <DocumentFileViewer
                docId={docId}
                fileName={document?.file_name}
                mimeType={document?.mime_type}
              />

              <div className="flex items-center justify-between text-xs text-neutral-400 pt-1">
                <span className="truncate max-w-[70%]">File: {document?.file_name}</span>
                <span>Size: {((document?.file_size_bytes || 0) / 1024).toFixed(1)} KB</span>
              </div>
            </Card>
          </div>

          {/* Right Column: Extracted Fields vs Registered Application Comparison + Officer Decision */}
          <div className="lg:col-span-6 flex flex-col gap-6">
            <Card className="flex flex-col gap-4 max-h-[680px] section-scroll pr-1.5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <h3 className="text-base font-semibold text-neutral-100">Discrepancy & Extraction Analysis</h3>
                  <p className="text-xs text-neutral-400">
                    Comparing actual extracted document details vs registered applicant profile
                  </p>
                </div>
                <ConfidenceMeter value={document?.overall_confidence} size="sm" className="w-44" />
              </div>

              {document?.ai_summary && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 leading-relaxed">
                  <span className="font-semibold block mb-1">AI Pipeline Summary:</span>
                  {document?.ai_summary}
                </div>
              )}

              {/* Cross-Check Table */}
              <div className="border border-white/10 rounded-xl overflow-x-auto text-xs">
                <table className="w-full text-left min-w-[340px]">
                  <thead className="bg-white/5 border-b border-white/10 text-neutral-400 uppercase text-[10px]">
                    <tr>
                      <th className="py-2 px-3">Field</th>
                      <th className="py-2 px-3">Registered Application</th>
                      <th className="py-2 px-3">Extracted from Document</th>
                      <th className="py-2 px-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    <tr className={isNameMismatched ? 'bg-amber-500/10' : ''}>
                      <td className="py-2.5 px-3 font-semibold text-neutral-300">Name</td>
                      <td className="py-2.5 px-3 text-neutral-100">{document?.applicant_name || 'Applicant'}</td>
                      <td className={`py-2.5 px-3 font-semibold ${isNameMismatched ? 'text-amber-400' : 'text-neutral-100'}`}>
                        {extracted.candidate_name || 'Not detected'}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {isNameMismatched ? (
                          <span className="text-amber-400 font-semibold">Mismatch</span>
                        ) : extracted.candidate_name ? (
                          <span className="text-emerald-400 font-semibold">Match</span>
                        ) : (
                          <span className="text-neutral-500">N/A</span>
                        )}
                      </td>
                    </tr>

                    <tr className={isDobMismatched ? 'bg-amber-500/10' : ''}>
                      <td className="py-2.5 px-3 font-semibold text-neutral-300">DOB</td>
                      <td className="py-2.5 px-3 text-neutral-100">{document?.applicant_dob || 'Not provided'}</td>
                      <td className={`py-2.5 px-3 ${isDobMismatched ? 'text-amber-400 font-semibold' : 'text-neutral-100'}`}>
                        {extracted.dob || 'Not detected'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold">
                        {isDobMismatched ? (
                          <span className="text-amber-400">Mismatch</span>
                        ) : extracted.dob ? (
                          <span className="text-emerald-400">Checked</span>
                        ) : (
                          <span className="text-neutral-500">Optional</span>
                        )}
                      </td>
                    </tr>

                    <tr className={isMarksMismatched ? 'bg-amber-500/10' : ''}>
                      <td className="py-2.5 px-3 font-semibold text-neutral-300">Score / Metric</td>
                      <td className="py-2.5 px-3 text-neutral-100">
                        {document?.document_type === 'INCOME_CERTIFICATE'
                          ? `₹${Number(document?.applicant_income || 0).toLocaleString('en-IN')}`
                          : document?.document_type === 'CATEGORY_CERTIFICATE'
                          ? document?.applicant_category
                          : document?.applicant_marks || 'Pending Entry'}
                      </td>
                      <td className={`py-2.5 px-3 font-semibold ${isMarksMismatched ? 'text-amber-400' : 'text-neutral-100'}`}>
                        {extracted.calculated_percentage != null
                          ? `${extracted.calculated_percentage}%`
                          : extracted.annual_family_income != null
                          ? `₹${Number(extracted.annual_family_income).toLocaleString('en-IN')}`
                          : extracted.social_category || extracted.document_number || 'Not detected'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold">
                        {isMarksMismatched ? (
                          <span className="text-amber-400">Mismatch</span>
                        ) : (
                          <span className="text-emerald-400">Checked</span>
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Complete Extracted Info & Multi-Signal Breakdown */}
              <ExtractedInfoGrid doc={document} />

              {/* Officer Decision Box (Only shown when document requires review; hidden once verified/rejected) */}
              {document?.status === 'VERIFIED' || document?.status === 'REJECTED' ? (
                <div
                  className={`p-4 rounded-xl border text-xs flex flex-col gap-2 ${
                    document.status === 'VERIFIED'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold flex items-center gap-1.5">
                      {document.status === 'VERIFIED' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-400" />
                      )}
                      Decision Finalized: {document.status}
                    </span>
                    {document.reviewed_at && (
                      <span className="text-[11px] opacity-80">
                        {new Date(document.reviewed_at).toLocaleString()}
                      </span>
                    )}
                  </div>
                  <p className="text-neutral-200">
                    <span className="font-semibold">Decided By:</span>{' '}
                    {document.reviewer_name || 'Automated Multi-Agent Pipeline'}
                  </p>
                  {(document.reviewer_remarks || document.rejection_reason) && (
                    <p className="text-neutral-300">
                      <span className="font-semibold">Remarks:</span>{' '}
                      {document.reviewer_remarks || document.rejection_reason}
                    </p>
                  )}
                </div>
              ) : (
                <div className="pt-3 border-t border-white/10 flex flex-col gap-3">
                  <label className="block text-xs font-semibold text-neutral-200">
                    Officer Evaluation Remarks (Mandatory):
                  </label>
                  <textarea
                    rows={3}
                    disabled={submitting}
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="e.g. Verified against original marksheet image, or Rejection due to mismatched name/category..."
                    className="w-full bg-[#181A22] border border-white/10 rounded-xl p-3 text-xs text-neutral-100 focus:outline-none focus:border-[#FF5722] disabled:opacity-60"
                  />

                  {submitting && (
                    <div className="flex items-center gap-2 text-xs text-[#FF5722]">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Recording decision, updating audit log & recalculating scholarship...</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <Button
                      type="button"
                      variant="danger"
                      size="md"
                      loading={submitting}
                      onClick={() => handleDecision('REJECT')}
                      icon={XCircle}
                      className="text-xs justify-center"
                    >
                      Reject with Remarks
                    </Button>

                    <Button
                      type="button"
                      variant="success"
                      size="md"
                      loading={submitting}
                      onClick={() => handleDecision('APPROVE')}
                      icon={CheckCircle2}
                      className="text-xs justify-center"
                    >
                      Approve Document
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};
