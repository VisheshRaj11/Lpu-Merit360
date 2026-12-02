import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { api } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  Upload,
  Shield,
  ArrowRight,
  Loader2,
  Eye,
  FileText
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { ConfidenceMeter } from '../../components/ui/ConfidenceMeter';
import { PipelineProcessingCard } from '../../components/ui/Spinner';
import { DocumentFileViewer, ExtractedInfoGrid } from '../../components/common/DocumentPreview';

export const DocumentUpload = () => {
  const [searchParams] = useSearchParams();
  const preselect = searchParams.get('reupload');
  const toast = useToast();
  const navigate = useNavigate();

  const [documentType, setDocumentType] = useState(preselect || '12TH_MARKSHEET');
  const [file, setFile] = useState(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState(null);
  const [fileHash, setFileHash] = useState('');
  const [uploading, setUploading] = useState(false);
  const [pipelineStep, setPipelineStep] = useState(0);
  const [lastUploadedDoc, setLastUploadedDoc] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [showUploadedFile, setShowUploadedFile] = useState(false);

  useEffect(() => {
    if (preselect) setDocumentType(preselect);
  }, [preselect]);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    };
  }, [localPreviewUrl]);

  // Animate multi-agent pipeline step progress while upload + LangGraph run
  useEffect(() => {
    if (!uploading) {
      setPipelineStep(0);
      return;
    }
    setPipelineStep(0);
    const timers = [
      setTimeout(() => setPipelineStep(1), 700),
      setTimeout(() => setPipelineStep(2), 1800),
      setTimeout(() => setPipelineStep(3), 3800),
      setTimeout(() => setPipelineStep(4), 6000),
    ];
    return () => timers.forEach(clearTimeout);
  }, [uploading]);

  const computeHash = async (fileObj) => {
    const buffer = await fileObj.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', buffer);
    const hashArray = Array.from(new Uint8Array(digest));
    const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    setFileHash(hashHex);
  };

  const selectFile = (selected) => {
    if (!selected) return;
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    setFile(selected);
    setLastUploadedDoc(null);
    setShowUploadedFile(false);
    computeHash(selected);
    if (selected.type?.startsWith('image/')) {
      setLocalPreviewUrl(URL.createObjectURL(selected));
    } else {
      setLocalPreviewUrl(null);
    }
  };

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    selectFile(selected);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files?.[0];
    selectFile(dropped);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.warning('File Required', 'Please choose a document to upload.');
      return;
    }

    setUploading(true);
    setLastUploadedDoc(null);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('document_type', documentType);

    try {
      const res = await api.post('/documents/upload/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setLastUploadedDoc(res.data);
      if (res.data.status === 'VERIFIED') {
        toast.success(
          'Document Auto-Verified',
          `LangGraph verified ${res.data.document_type_display} with ${res.data.overall_confidence}% confidence.`
        );
      } else if (res.data.status === 'REVIEW') {
        toast.warning(
          'Sent to Officer Queue',
          `Scored ${res.data.overall_confidence}%. A verification officer will inspect highlighted signals.`
        );
      } else if (res.data.status === 'REJECTED') {
        toast.error(
          'Document Rejected',
          res.data.rejection_reason || 'Verification criteria not met.'
        );
      } else {
        toast.info('Processing Complete', 'Document verification pipeline finished.');
      }
    } catch (err) {
      console.error(err);
      toast.error('Upload Failed', err.response?.data?.detail || 'An error occurred during upload.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-4 flex flex-col gap-6 sm:gap-8">
      <div>
        <span className="text-xs font-semibold text-[#FF5722] tracking-wider uppercase">
          Document Upload Center
        </span>
        <h1 className="font-sans text-2xl sm:text-4xl font-bold tracking-tight text-neutral-100 mt-1">
          Admission Document Verification
        </h1>
        <p className="text-xs text-neutral-400 mt-1">
          Upload official marksheets, IDs, or certificates for LangGraph multimodal parsing and multi-signal verification.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* Left Upload Form */}
        <div className="lg:col-span-6 flex flex-col gap-5">
          <Card className="flex flex-col gap-5">
            <div>
              <label className="block text-xs font-semibold text-neutral-300 uppercase tracking-wide mb-2">
                1. Select Document Category
              </label>
              <select
                value={documentType}
                disabled={uploading}
                onChange={(e) => setDocumentType(e.target.value)}
                className="w-full bg-[#181A22] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-neutral-100 focus:outline-none focus:border-[#FF5722] disabled:opacity-60"
              >
                <option value="10TH_MARKSHEET">Class 10th Marksheet (Secondary)</option>
                <option value="12TH_MARKSHEET">Class 12th Marksheet (Senior Secondary)</option>
                <option value="ENTRANCE_SCORECARD">Entrance Exam Scorecard (LPUNEST / JEE)</option>
                <option value="ID_PROOF">Government Identity Proof (Aadhaar / Passport)</option>
                <option value="PASSPORT_PHOTO">Passport Sized Photograph</option>
                <option value="CATEGORY_CERTIFICATE">Category / Caste Certificate</option>
                <option value="INCOME_CERTIFICATE">Family Income Certificate</option>
              </select>
            </div>

            {/* Drag and Drop Zone */}
            <div>
              <label className="block text-xs font-semibold text-neutral-300 uppercase tracking-wide mb-2">
                2. Select or Drag File (PDF, PNG, JPG up to 15MB)
              </label>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!uploading) setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  if (!uploading) handleDrop(e);
                }}
                className={`border-2 border-dashed rounded-2xl p-6 sm:p-8 flex flex-col items-center justify-center gap-3 transition-colors text-center ${
                  uploading ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
                } ${
                  dragOver
                    ? 'border-[#FF5722] bg-[#FF5722]/5'
                    : 'border-white/15 hover:border-white/30 bg-[#14161E]'
                }`}
                onClick={() => !uploading && document.getElementById('file-input').click()}
              >
                {localPreviewUrl ? (
                  <img
                    src={localPreviewUrl}
                    alt="Selected document preview"
                    className="max-h-40 rounded-lg border border-white/15 object-contain shadow-md"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-neutral-300">
                    {file ? (
                      <FileText className="w-6 h-6 text-[#FF5722]" />
                    ) : (
                      <Upload className="w-6 h-6 text-[#FF5722]" />
                    )}
                  </div>
                )}

                <div>
                  <p className="text-sm font-medium text-neutral-200 break-all">
                    {file ? file.name : 'Click to browse or drag file here'}
                  </p>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    {file
                      ? `${(file.size / (1024 * 1024)).toFixed(2)} MB · ${file.type || 'Document'}`
                      : 'Supported: PDF, JPG, PNG'}
                  </p>
                </div>
                <input
                  id="file-input"
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            </div>

            {/* Instant SHA-256 Hash Display */}
            {fileHash && (
              <div className="p-3 bg-white/5 rounded-xl border border-white/10 flex items-center justify-between text-xs">
                <span className="text-neutral-400 font-mono">SHA-256: {fileHash.substring(0, 16)}...</span>
                <span className="text-emerald-400 font-medium flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5" /> Hash Ready
                </span>
              </div>
            )}

            <Button
              type="button"
              variant="primary"
              size="md"
              loading={uploading}
              onClick={handleUpload}
              icon={Upload}
              className="w-full mt-1"
            >
              {uploading ? 'Verifying Document via Multi-Agent Pipeline...' : 'Start Automated Verification'}
            </Button>

            {uploading && (
              <div className="p-3 rounded-xl bg-[#FF5722]/10 border border-[#FF5722]/30 flex items-center gap-2.5 text-xs text-neutral-200">
                <Loader2 className="w-4 h-4 text-[#FF5722] animate-spin shrink-0" />
                <span>Running quality check, AI multimodal extraction, cross-validation & scoring...</span>
              </div>
            )}
          </Card>

          {/* Privacy & Masking Notice */}
          <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex items-start gap-3 text-xs text-neutral-400">
            <Shield className="w-4 h-4 text-[#FF5722] shrink-0 mt-0.5" />
            <p>
              Privacy Notice: Sensitive government numbers (e.g. Aadhaar) are automatically masked in compliance with data privacy regulations. Only the last 4 digits are retained.
            </p>
          </div>
        </div>

        {/* Right Verification Feedback & Extracted Document Details */}
        <div className="lg:col-span-6 flex flex-col gap-6">
          {uploading ? (
            <PipelineProcessingCard activeStep={pipelineStep} fileName={file?.name} />
          ) : lastUploadedDoc ? (
            <Card className="flex flex-col gap-4 border-[#FF5722]/30 max-h-[640px] section-scroll pr-1.5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <span className="text-xs font-semibold uppercase text-neutral-300 block">
                    Verification Pipeline Result
                  </span>
                  <span className="text-[11px] text-neutral-400">{lastUploadedDoc.file_name}</span>
                </div>
                <Badge
                  variant={
                    lastUploadedDoc.status === 'VERIFIED'
                      ? 'verified'
                      : lastUploadedDoc.status === 'REVIEW'
                      ? 'review'
                      : lastUploadedDoc.status === 'REJECTED'
                      ? 'rejected'
                      : 'pending'
                  }
                >
                  {lastUploadedDoc.status}
                </Badge>
              </div>

              <ConfidenceMeter value={lastUploadedDoc.overall_confidence} />

              {lastUploadedDoc.flags && lastUploadedDoc.flags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {lastUploadedDoc.flags.map((flag, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-[10px] font-semibold text-amber-300"
                    >
                      {flag}
                    </span>
                  ))}
                </div>
              )}

              {lastUploadedDoc.ai_summary && (
                <div className="p-3 bg-white/5 rounded-xl text-xs text-neutral-300 leading-relaxed border border-white/5">
                  <span className="font-semibold text-neutral-200 block mb-1">AI Pipeline Summary:</span>
                  {lastUploadedDoc.ai_summary}
                </div>
              )}

              {lastUploadedDoc.rejection_reason && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-300">
                  <span className="font-semibold block mb-1">Action Required:</span>
                  {lastUploadedDoc.rejection_reason}
                </div>
              )}

              {/* Toggle original uploaded preview */}
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowUploadedFile(!showUploadedFile)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF5722] hover:underline"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{showUploadedFile ? 'Hide Uploaded File Preview' : 'Preview Uploaded File'}</span>
                </button>
              </div>

              {showUploadedFile && (
                <DocumentFileViewer
                  docId={lastUploadedDoc.id}
                  fileName={lastUploadedDoc.file_name}
                  mimeType={lastUploadedDoc.mime_type}
                />
              )}

              {/* Full Document-Specific Extracted Information */}
              <ExtractedInfoGrid doc={lastUploadedDoc} />

              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate('/student/dashboard')}
                icon={ArrowRight}
                iconPosition="right"
                className="mt-1 text-xs"
              >
                Return to Verification Hub
              </Button>
            </Card>
          ) : (
            <div className="p-6 rounded-2xl bg-[#14161E] border border-white/10 flex flex-col gap-4 text-xs">
              <h3 className="text-sm font-semibold text-neutral-200">How Automated Verification Works</h3>
              <div className="space-y-3 text-neutral-400">
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-white/10 text-white flex items-center justify-center font-bold text-[10px] shrink-0">
                    1
                  </span>
                  <p>
                    <strong className="text-neutral-200">Quality & Blur Inspection:</strong> Measures sharpness variance, contrast, and resolution before reading.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-white/10 text-white flex items-center justify-center font-bold text-[10px] shrink-0">
                    2
                  </span>
                  <p>
                    <strong className="text-neutral-200">Multimodal Extraction & Classification:</strong> Extracts real candidate details and verifies the uploaded file matches the selected category.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-white/10 text-white flex items-center justify-center font-bold text-[10px] shrink-0">
                    3
                  </span>
                  <p>
                    <strong className="text-neutral-200">Cross-Validation & Biometrics:</strong> Compares extracted values against your application form and runs duplicate & face detection.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-white/10 text-white flex items-center justify-center font-bold text-[10px] shrink-0">
                    4
                  </span>
                  <p>
                    <strong className="text-neutral-200">Multi-Signal Confidence Routing:</strong> Computes a transparent 5-signal score (HIGH auto-verified, MEDIUM routed to officer, LOW rejected).
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
