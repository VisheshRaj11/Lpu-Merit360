import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { api } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  Upload,
  FileCheck2,
  FileText,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  Shield,
  ArrowRight
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { ConfidenceMeter } from '../../components/ui/ConfidenceMeter';

export const DocumentUpload = () => {
  const [searchParams] = useSearchParams();
  const preselect = searchParams.get('reupload');
  const toast = useToast();
  const navigate = useNavigate();

  const [documentType, setDocumentType] = useState(preselect || '12TH_MARKSHEET');
  const [file, setFile] = useState(null);
  const [fileHash, setFileHash] = useState('');
  const [uploading, setUploading] = useState(false);
  const [lastUploadedDoc, setLastUploadedDoc] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    if (preselect) setDocumentType(preselect);
  }, [preselect]);

  // Client-side SHA-256 computation
  const computeHash = async (fileObj) => {
    const buffer = await fileObj.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', buffer);
    const hashArray = Array.from(new Uint8Array(digest));
    const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    setFileHash(hashHex);
  };

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (selected) {
      setFile(selected);
      computeHash(selected);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) {
      setFile(dropped);
      computeHash(dropped);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.warning('File Required', 'Please choose a document to upload.');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('document_type', documentType);

    try {
      const res = await api.post('/documents/upload/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setLastUploadedDoc(res.data);
      if (res.data.status === 'VERIFIED') {
        toast.success('Document Auto-Verified', `LangGraph verified ${res.data.document_type_display} with ${res.data.overall_confidence}% confidence.`);
      } else if (res.data.status === 'REVIEW') {
        toast.warning('Sent to Officer Queue', 'A minor discrepancy was detected. A verification officer will review shortly.');
      } else if (res.data.status === 'REJECTED') {
        toast.error('Document Rejected', res.data.rejection_reason || 'Verification criteria not met.');
      } else {
        toast.info('Processing Started', 'Document verification pipeline initiated.');
      }
    } catch (err) {
      console.error(err);
      toast.error('Upload Failed', err.response?.data?.detail || 'An error occurred during upload.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-4 flex flex-col gap-8">
      <div>
        <span className="text-xs font-semibold text-[#FF5722] tracking-wider uppercase">Document Upload Center</span>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-neutral-100 mt-1">
          Admission Document Verification
        </h1>
        <p className="text-xs text-neutral-400 mt-1">
          Upload official marksheets and certificates for LangGraph automated parsing and DigiLocker validation.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Upload Form */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <Card className="flex flex-col gap-5">
            <div>
              <label className="block text-xs font-semibold text-neutral-300 uppercase tracking-wide mb-2">
                1. Select Document Category
              </label>
              <select
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value)}
                className="w-full bg-[#181A22] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-neutral-100 focus:outline-none focus:border-[#FF5722]"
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
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center gap-3 transition-colors text-center cursor-pointer ${
                  dragOver
                    ? 'border-[#FF5722] bg-[#FF5722]/5'
                    : 'border-white/15 hover:border-white/30 bg-[#14161E]'
                }`}
                onClick={() => document.getElementById('file-input').click()}
              >
                <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-neutral-300">
                  <Upload className="w-6 h-6 text-[#FF5722]" />
                </div>
                <div>
                  <p className="text-sm font-medium text-neutral-200">
                    {file ? file.name : 'Click to browse or drag file here'}
                  </p>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    {file ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : 'Supported: PDF, JPG, PNG'}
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
              className="w-full mt-2"
            >
              Start Automated Verification
            </Button>
          </Card>

          {/* Privacy & Masking Notice */}
          <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex items-start gap-3 text-xs text-neutral-400">
            <Shield className="w-4 h-4 text-[#FF5722] shrink-0 mt-0.5" />
            <p>
              Privacy Notice: Sensitive government numbers (e.g. Aadhaar) are masked in compliance with data privacy regulations. Only the last 4 digits are retained in verification reports.
            </p>
          </div>
        </div>

        {/* Right Verification Feedback & Rules */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {lastUploadedDoc ? (
            <Card className="flex flex-col gap-4 border-[#FF5722]/30">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-xs font-semibold uppercase text-neutral-300">Pipeline Result</span>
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

              {lastUploadedDoc.ai_summary && (
                <div className="p-3 bg-white/5 rounded-xl text-xs text-neutral-300 leading-relaxed border border-white/5">
                  <span className="font-semibold text-neutral-200 block mb-1">AI Pipeline Analysis:</span>
                  {lastUploadedDoc.ai_summary}
                </div>
              )}

              {lastUploadedDoc.rejection_reason && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-300">
                  <span className="font-semibold block mb-1">Action Required:</span>
                  {lastUploadedDoc.rejection_reason}
                </div>
              )}

              {lastUploadedDoc.extracted_fields && Object.keys(lastUploadedDoc.extracted_fields).length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-white/10 text-xs text-neutral-300">
                  <span className="font-semibold text-neutral-200 block">Extracted Fields:</span>
                  {lastUploadedDoc.extracted_fields.candidate_name && (
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Name:</span>
                      <span className="font-medium text-neutral-200">{lastUploadedDoc.extracted_fields.candidate_name}</span>
                    </div>
                  )}
                  {lastUploadedDoc.extracted_fields.roll_number && (
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Roll No:</span>
                      <span className="font-mono text-neutral-200">{lastUploadedDoc.extracted_fields.roll_number}</span>
                    </div>
                  )}
                  {lastUploadedDoc.extracted_fields.calculated_percentage && (
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Percentage:</span>
                      <span className="font-bold text-emerald-400">{lastUploadedDoc.extracted_fields.calculated_percentage}%</span>
                    </div>
                  )}
                </div>
              )}

              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate('/student/dashboard')}
                icon={ArrowRight}
                iconPosition="right"
                className="mt-2 text-xs"
              >
                Return to Dashboard
              </Button>
            </Card>
          ) : (
            <div className="p-6 rounded-2xl bg-[#14161E] border border-white/10 flex flex-col gap-4 text-xs">
              <h3 className="text-sm font-semibold text-neutral-200">How Automated Verification Works</h3>
              <div className="space-y-3 text-neutral-400">
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-white/10 text-white flex items-center justify-center font-bold text-[10px] shrink-0">1</span>
                  <p><strong className="text-neutral-200">Optical OCR & Deskew:</strong> Cleans noise, straightens rotation, and extracts text lines.</p>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-white/10 text-white flex items-center justify-center font-bold text-[10px] shrink-0">2</span>
                  <p><strong className="text-neutral-200">Cross-Validation:</strong> Compares extracted name, roll number, and marks with registered application data.</p>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-white/10 text-white flex items-center justify-center font-bold text-[10px] shrink-0">3</span>
                  <p><strong className="text-neutral-200">DigiLocker Lookup:</strong> Cross-checks digital PKI certificate signatures for authenticity.</p>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-white/10 text-white flex items-center justify-center font-bold text-[10px] shrink-0">4</span>
                  <p><strong className="text-neutral-200">Human Officer Safeguard:</strong> Any score between 50% and 84% is decided by a human officer before irreversible decisions.</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
