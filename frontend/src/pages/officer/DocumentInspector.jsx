import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  FileCheck2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowLeft,
  Shield,
  Eye,
  FileText,
  UserCheck,
  Send
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { ConfidenceMeter } from '../../components/ui/ConfidenceMeter';
import { Skeleton } from '../../components/ui/Skeleton';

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
  const isBlurry = document?.flags?.includes('DOCUMENT_ILLEGIBLE_OR_BLURRY');
  const isDuplicate = document?.flags?.includes('DUPLICATE_FILE_DETECTED_ACROSS_APPLICANTS');

  return (
    <div className="max-w-7xl mx-auto py-4 flex flex-col gap-6">
      {/* Top Navigation */}
      <div className="flex items-center justify-between pb-4 border-b border-white/10">
        <button
          onClick={() => navigate('/officer/queue')}
          className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Review Queue
        </button>

        <div className="flex items-center gap-2">
          <span className="text-xs text-neutral-400">Doc ID: {docId}</span>
          <Badge
            variant={
              document?.status === 'VERIFIED'
                ? 'verified'
                : document?.status === 'REVIEW'
                ? 'review'
                : 'rejected'
            }
          >
            {document?.status}
          </Badge>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <Skeleton className="lg:col-span-6 h-[500px] rounded-2xl" />
          <Skeleton className="lg:col-span-6 h-[500px] rounded-2xl" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Original Document Inspection Scan View */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            <Card className="flex flex-col gap-3 p-4">
              <div className="flex items-center justify-between text-xs text-neutral-400 border-b border-white/10 pb-2">
                <span className="font-semibold text-neutral-200">{document?.document_type_display}</span>
                <span>SHA: {document?.file_hash?.substring(0, 12)}...</span>
              </div>

              {/* Document Visual Render */}
              <div className="w-full bg-[#08090C] rounded-xl border border-white/10 p-4 flex flex-col items-center justify-center min-h-[420px] relative overflow-hidden">
                <div className="w-full max-w-sm bg-neutral-100 text-neutral-900 rounded-lg p-6 shadow-2xl border border-neutral-300 font-sans text-xs flex flex-col gap-3">
                  <div className="border-b border-neutral-400 pb-2 text-center">
                    <span className="text-[10px] font-bold text-neutral-500 uppercase block">Central Board of Secondary Education</span>
                    <span className="font-serif font-bold text-sm text-neutral-900">PROVISIONAL CERTIFICATE</span>
                  </div>

                  <div className="space-y-1.5 py-2">
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Candidate Name:</span>
                      <span className={`font-bold ${isNameMismatched ? 'bg-amber-300 px-1 rounded text-neutral-900' : ''}`}>
                        {document?.extracted_fields?.candidate_name || 'Not detected'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Roll Number:</span>
                      <span className="font-mono">{document?.extracted_fields?.roll_number || 'Not detected'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Passing Year:</span>
                      <span>{document?.extracted_fields?.passing_year || 'Not detected'}</span>
                    </div>
                    {document?.extracted_fields?.calculated_percentage && (
                      <div className="flex justify-between">
                        <span className="text-neutral-500">Percentage:</span>
                        <span className="font-bold">{document?.extracted_fields?.calculated_percentage}%</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-neutral-300 flex justify-between items-center text-[10px] text-neutral-600">
                    <span>DIGITALLY SIGNED</span>
                    <span className="text-emerald-700 font-bold">DIGILOCKER VERIFIED</span>
                  </div>
                </div>

                {/* Warning watermark if flagged */}
                {document?.status === 'REVIEW' && (
                  <div className="absolute top-4 right-4 bg-amber-500/20 border border-amber-500/40 text-amber-300 px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" /> Flagged for Discrepancy
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between text-xs text-neutral-400 pt-1">
                <span>File: {document?.file_name}</span>
                <span>Size: {(document?.file_size_bytes / 1024).toFixed(1)} KB</span>
              </div>
            </Card>
          </div>

          {/* Right Column: Extracted Fields vs Registered Application Comparison */}
          <div className="lg:col-span-6 flex flex-col gap-6">
            <Card className="flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <h3 className="text-base font-semibold text-neutral-100">Discrepancy Analysis</h3>
                  <p className="text-xs text-neutral-400">Comparing extracted document text vs student application form</p>
                </div>
                <ConfidenceMeter value={document?.overall_confidence} size="sm" className="w-36" />
              </div>

              {/* AI Diagnosis Summary */}
              {document?.ai_summary && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 leading-relaxed">
                  <span className="font-semibold block mb-1">AI Flag Reason:</span>
                  {document?.ai_summary}
                </div>
              )}

              {/* Side-by-side Field Comparison Table */}
              <div className="border border-white/10 rounded-xl overflow-x-auto text-xs">
                <table className="w-full text-left min-w-[320px]">
                  <thead className="bg-white/5 border-b border-white/10 text-neutral-400 uppercase text-[10px]">
                    <tr>
                      <th className="py-2 px-3">Field</th>
                      <th className="py-2 px-3">Registered on Application</th>
                      <th className="py-2 px-3">Extracted from Marksheet</th>
                      <th className="py-2 px-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {/* Candidate Name */}
                    <tr className={isNameMismatched ? 'bg-amber-500/10' : ''}>
                      <td className="py-2.5 px-3 font-semibold text-neutral-300">Name</td>
                      <td className="py-2.5 px-3 text-neutral-100">{document?.applicant_name || 'Registered Applicant'}</td>
                      <td className={`py-2.5 px-3 font-semibold ${isNameMismatched ? 'text-amber-400' : 'text-neutral-100'}`}>
                        {document?.extracted_fields?.candidate_name || 'Not detected'}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {isNameMismatched ? (
                          <span className="text-amber-400 font-semibold">Mismatch</span>
                        ) : document?.extracted_fields?.candidate_name ? (
                          <span className="text-emerald-400 font-semibold">Match</span>
                        ) : (
                          <span className="text-neutral-500">Unverified</span>
                        )}
                      </td>
                    </tr>

                    {/* Date of Birth */}
                    <tr>
                      <td className="py-2.5 px-3 font-semibold text-neutral-300">DOB</td>
                      <td className="py-2.5 px-3 text-neutral-100">{document?.applicant_dob || 'On record'}</td>
                      <td className="py-2.5 px-3 text-neutral-100">{document?.extracted_fields?.dob || 'Not detected'}</td>
                      <td className="py-2.5 px-3 text-right text-emerald-400 font-semibold">
                        {document?.extracted_fields?.dob ? 'Verified' : 'Optional'}
                      </td>
                    </tr>

                    {/* Marks / Percentage */}
                    <tr>
                      <td className="py-2.5 px-3 font-semibold text-neutral-300">Percentage</td>
                      <td className="py-2.5 px-3 text-neutral-100">{document?.applicant_marks || 'On record'}</td>
                      <td className="py-2.5 px-3 text-neutral-100">
                        {document?.extracted_fields?.calculated_percentage ? `${document.extracted_fields.calculated_percentage}%` : 'Not detected'}
                      </td>
                      <td className="py-2.5 px-3 text-right text-emerald-400 font-semibold">
                        {document?.extracted_fields?.calculated_percentage ? 'Verified' : 'Pending'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Officer Decision Box */}
              <div className="pt-3 border-t border-white/10 flex flex-col gap-3">
                <label className="block text-xs font-semibold text-neutral-200">
                  Officer Evaluation Remarks (Mandatory):
                </label>
                <textarea
                  rows={3}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="e.g. Identity verified via secondary Aadhaar enrollment record, or Rejection due to unresolvable name mismatch..."
                  className="w-full bg-[#181A22] border border-white/10 rounded-xl p-3 text-xs text-neutral-100 focus:outline-none focus:border-[#FF5722]"
                />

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
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};
