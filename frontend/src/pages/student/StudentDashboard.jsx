import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, api } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  FileCheck2,
  Upload,
  CheckCircle2,
  ArrowRight,
  FileText,
  Sliders,
  RefreshCw,
  Eye,
  X,
  Loader2
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { ConfidenceMeter } from '../../components/ui/ConfidenceMeter';
import { LoadingPanel, Spinner } from '../../components/ui/Spinner';
import { DocumentFileViewer, ExtractedInfoGrid } from '../../components/common/DocumentPreview';

export const StudentDashboard = () => {
  const { user } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [application, setApplication] = useState(null);
  const [scholarship, setScholarship] = useState(null);

  // Modal state for inspecting uploaded document + full extracted info
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  const fetchDashboardData = async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const [docsRes, appRes, scholRes] = await Promise.all([
        api.get('/documents/my-documents/'),
        api.get('/applications/my-application/'),
        api.get('/scholarships/my-result/'),
      ]);

      setDocuments(docsRes.data);
      setApplication(appRes.data);
      setScholarship(scholRes.data);
    } catch (err) {
      console.error('Error loading dashboard:', err);
      toast.error('Sync Error', 'Could not synchronize live application records.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData(false);
  }, []);

  const openDocumentModal = async (doc) => {
    setSelectedDoc(doc);
    setModalLoading(true);
    try {
      const res = await api.get(`/documents/${doc.id}/`);
      setSelectedDoc(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setModalLoading(false);
    }
  };

  const totalDocs = documents.length;
  const verifiedDocs = documents.filter((d) => d.status === 'VERIFIED').length;
  const reviewDocs = documents.filter((d) => d.status === 'REVIEW').length;
  const rejectedDocs = documents.filter((d) => d.status === 'REJECTED').length;

  const summarizeExtracted = (doc) => {
    const f = doc.extracted_fields || {};
    const parts = [];
    if (f.candidate_name) parts.push(`Name: ${f.candidate_name}`);
    if (f.roll_number) parts.push(`Roll: ${f.roll_number}`);
    else if (f.document_number) parts.push(`ID: ${f.document_number}`);
    if (f.calculated_percentage != null) parts.push(`Score: ${f.calculated_percentage}%`);
    if (f.annual_family_income != null) parts.push(`Income: ₹${Number(f.annual_family_income).toLocaleString('en-IN')}`);
    if (f.social_category) parts.push(`Category: ${f.social_category}`);
    if (f.board_or_authority) parts.push(`Authority: ${f.board_or_authority}`);
    return parts;
  };

  return (
    <div className="flex flex-col gap-8 py-2">
      {/* Top Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-[#FF5722] tracking-wider uppercase">Applicant Workspace</span>
            <span className="text-neutral-500">·</span>
            <span className="text-xs text-neutral-400">
              Application #{application?.application_number || 'Pending Submission'}
            </span>
          </div>
          <h1 className="font-sans text-2xl sm:text-4xl font-bold tracking-tight text-neutral-100">
            Welcome, {user?.full_name}
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Track real-time document verification, transparent scholarship calculations, and unlock external benefits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <Button
            variant="secondary"
            size="sm"
            loading={refreshing}
            onClick={() => fetchDashboardData(true)}
            icon={RefreshCw}
            className="text-xs"
          >
            {refreshing ? 'Refreshing...' : 'Refresh Status'}
          </Button>
          <Link to="/student/upload">
            <Button variant="primary" size="sm" icon={Upload} className="text-xs">
              Upload Documents
            </Button>
          </Link>
        </div>
      </div>

      {loading ? (
        <LoadingPanel
          title="Loading Verification & Scholarship Workspace..."
          subtitle="Fetching your uploaded documents, multi-agent confidence scores, and scholarship breakdown."
        />
      ) : (
        <>
          {/* Progress Stepper Banner */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#14161E] border border-white/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center font-bold shrink-0">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-neutral-200">
                  Application Pipeline:{' '}
                  {verifiedDocs === totalDocs && totalDocs > 0 ? 'Verification Complete' : 'Verification In Progress'}
                </h4>
                <p className="text-xs text-neutral-400">
                  {verifiedDocs} of {totalDocs || 4} mandatory documents verified.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <Link to="/student/application" className="w-full sm:w-auto">
                <Button variant="ghost" size="sm" className="w-full sm:w-auto text-xs text-neutral-300">
                  Edit Application Details
                </Button>
              </Link>
              <Link to="/student/simulator" className="w-full sm:w-auto">
                <Button variant="secondary" size="sm" icon={Sliders} className="w-full sm:w-auto text-xs">
                  Test Simulator
                </Button>
              </Link>
            </div>
          </div>

          {/* Key Metric Highlights Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-neutral-400 uppercase">Documents Uploaded</span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-neutral-100">{totalDocs}</span>
                <span className="text-xs text-neutral-400">/ 5 required</span>
              </div>
              <div className="mt-2 flex gap-1.5 flex-wrap">
                <Badge variant="verified" size="sm">{verifiedDocs} Verified</Badge>
                {reviewDocs > 0 && <Badge variant="review" size="sm">{reviewDocs} In Review</Badge>}
                {rejectedDocs > 0 && <Badge variant="rejected" size="sm">{rejectedDocs} Flagged</Badge>}
              </div>
            </Card>

            <Card className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-neutral-400 uppercase">Eligible Scholarship</span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-[#FF5722]">
                  {scholarship?.final_percentage ?? 0}%
                </span>
                <span className="text-xs text-neutral-400">Tuition Waiver</span>
              </div>
              <span className="text-xs text-emerald-400 font-medium flex items-center gap-1 mt-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Deterministic Rules Engine
              </span>
            </Card>

            <Card className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-neutral-400 uppercase">LPUNEST / Entrance</span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-neutral-100">
                  {application?.entrance_score ?? 0}
                </span>
                <span className="text-xs text-neutral-400">/ 100 Marks</span>
              </div>
              <span className="text-xs text-neutral-400 mt-1">
                {application?.entrance_score > 0 ? 'Verified on Application' : 'Score Pending Entry'}
              </span>
            </Card>

            <Card className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-neutral-400 uppercase">Policy Assistant</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-bold text-purple-400">RAG AI</span>
              </div>
              <Link to="/student/chatbot" className="text-xs text-[#FF5722] hover:underline flex items-center gap-1 mt-1">
                <span>Ask questions with citations</span> <ArrowRight className="w-3 h-3" />
              </Link>
            </Card>
          </div>

          {/* Main Two-Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Document Verification Status List */}
            <div className="lg:col-span-8 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-neutral-100">Document Verification Center</h2>
                  <p className="text-xs text-neutral-400">
                    Click any uploaded document to view original scan & full extracted details
                  </p>
                </div>
                <Link to="/student/upload">
                  <Button variant="outline" size="sm" icon={Upload} className="text-xs">
                    Upload New
                  </Button>
                </Link>
              </div>

              {documents.length === 0 ? (
                <Card className="text-center py-12 flex flex-col items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-white/5 text-neutral-400 flex items-center justify-center">
                    <FileText className="w-6 h-6" />
                  </div>
                  <h4 className="text-base font-semibold text-neutral-200">No Documents Uploaded Yet</h4>
                  <p className="text-xs text-neutral-400 max-w-sm">
                    Upload your 10th marksheet, 12th marksheet, ID proof, or entrance scorecard to trigger automated verification.
                  </p>
                  <Link to="/student/upload" className="mt-2">
                    <Button variant="primary" size="sm" icon={Upload}>
                      Upload Documents Now
                    </Button>
                  </Link>
                </Card>
              ) : (
                <div className="flex flex-col gap-3 max-h-[460px] section-scroll pr-1.5">
                  {documents.map((doc) => {
                    const summaryChips = summarizeExtracted(doc);
                    return (
                      <div
                        key={doc.id || doc._id}
                        className="p-4 rounded-2xl bg-[#14161E] border border-white/10 hover:border-white/20 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center shrink-0 mt-0.5">
                            <FileCheck2 className="w-5 h-5 text-neutral-300" />
                          </div>
                          <div className="flex flex-col gap-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-semibold text-neutral-200">
                                {doc.document_type_display || doc.document_type}
                              </span>
                              <Badge
                                variant={
                                  doc.status === 'VERIFIED'
                                    ? 'verified'
                                    : doc.status === 'REVIEW'
                                    ? 'review'
                                    : doc.status === 'REJECTED'
                                    ? 'rejected'
                                    : 'pending'
                                }
                                size="sm"
                              >
                                {doc.status}
                              </Badge>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
                              <span className="truncate max-w-[200px]" title={doc.file_name}>
                                {doc.file_name}
                              </span>
                              <span>·</span>
                              <span>SHA: {doc.file_hash ? `${doc.file_hash.substring(0, 8)}...` : 'Computed'}</span>
                              <span>·</span>
                              <span>{doc.created_at ? new Date(doc.created_at).toLocaleDateString() : 'Today'}</span>
                            </div>

                            {/* Real extracted summary info chips */}
                            {summaryChips.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 mt-1">
                                {summaryChips.map((chip, cIdx) => (
                                  <span
                                    key={cIdx}
                                    className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[11px] text-neutral-200"
                                  >
                                    {chip}
                                  </span>
                                ))}
                              </div>
                            )}

                            {doc.rejection_reason && (
                              <p className="text-xs text-rose-400 mt-1 font-medium bg-rose-500/10 p-2 rounded-lg border border-rose-500/20">
                                Reason: {doc.rejection_reason}
                              </p>
                            )}

                            {doc.status === 'REVIEW' && doc.ai_summary && (
                              <p className="text-xs text-amber-300 mt-1 bg-amber-500/10 p-2 rounded-lg border border-amber-500/20">
                                Review Note: {doc.ai_summary}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Confidence meter & Actions */}
                        <div className="flex flex-col items-start sm:items-end gap-2.5 shrink-0 min-w-[180px]">
                          <ConfidenceMeter
                            value={doc.overall_confidence ?? 0}
                            size="sm"
                            className="w-full sm:w-48"
                          />

                          <div className="flex items-center gap-2 flex-wrap">
                            <Button
                              variant="outline"
                              size="sm"
                              icon={Eye}
                              onClick={() => openDocumentModal(doc)}
                              className="text-xs"
                            >
                              View Info
                            </Button>

                            {doc.status === 'REJECTED' && (
                              <Link to={`/student/upload?reupload=${doc.document_type}`}>
                                <Button variant="danger" size="sm" className="text-xs">
                                  Re-Upload
                                </Button>
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Column: Scholarship Breakdown & Quick Actions */}
            <div className="lg:col-span-4 flex flex-col gap-6">
              <Card className="flex flex-col gap-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-neutral-300">
                    Scholarship Summary
                  </h3>
                  <Badge variant="verified" size="sm">Rule Engine Active</Badge>
                </div>

                <div className="flex flex-col items-center py-3 text-center">
                  <span className="text-xs text-neutral-400 uppercase font-medium">Approved Waiver</span>
                  <span className="font-sans text-5xl font-bold text-[#FF5722] mt-1">
                    {scholarship?.final_percentage ?? 0}%
                  </span>
                  <span className="text-xs text-neutral-300 mt-1">Applicable across 8 semesters</span>
                </div>

                <div className="space-y-2 pt-2 border-t border-white/10 text-xs max-h-[210px] section-scroll pr-1">
                  {scholarship?.calculated_breakdown && scholarship.calculated_breakdown.length > 0 ? (
                    scholarship.calculated_breakdown.map((item, idx) => (
                      <div key={idx} className="flex justify-between text-neutral-300">
                        <span className="truncate pr-2">{item.factor}</span>
                        <span className="font-semibold text-emerald-400 shrink-0">+{item.contribution}%</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-neutral-400 text-center py-1">Complete application to see calculated breakdown.</p>
                  )}
                  <div className="flex justify-between pt-2 border-t border-white/10 text-neutral-100 font-bold">
                    <span>Total Calculated Waiver</span>
                    <span className="text-[#FF5722]">{scholarship?.final_percentage ?? 0}%</span>
                  </div>
                </div>

                <Link to="/student/scholarship" className="w-full mt-2">
                  <Button variant="secondary" size="sm" className="w-full text-xs" icon={ArrowRight} iconPosition="right">
                    View Full Itemized Breakdown
                  </Button>
                </Link>
              </Card>

              {/* Chatbot Prompt Widget */}
              <div className="p-5 rounded-2xl bg-[#FAF6EF] text-[#0D0E12] border border-[#DDD2C0] shadow-xl flex flex-col gap-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-neutral-800">
                  <span className="w-2 h-2 rounded-full bg-[#FF5722]" />
                  <span>Have Questions About Slabs?</span>
                </div>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Ask our RAG policy chatbot about semester retention criteria, renewal CGPA, or state quota schemes.
                </p>
                <Link to="/student/chatbot">
                  <Button variant="primary" size="sm" className="w-full text-xs">
                    Open Policy Chatbot
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Uploaded Document & Extracted Details Modal */}
      {selectedDoc && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          onClick={() => setSelectedDoc(null)}
        >
          <div
            className="w-full max-w-5xl max-h-[90vh] bg-[#0D0E12] border border-white/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 sm:px-6 py-4 bg-[#14161E] border-b border-white/10 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-semibold text-neutral-100">
                    {selectedDoc.document_type_display || selectedDoc.document_type}
                  </h3>
                  <Badge
                    variant={
                      selectedDoc.status === 'VERIFIED'
                        ? 'verified'
                        : selectedDoc.status === 'REVIEW'
                        ? 'review'
                        : 'rejected'
                    }
                    size="sm"
                  >
                    {selectedDoc.status}
                  </Badge>
                </div>
                <p className="text-xs text-neutral-400 truncate mt-0.5">
                  File: {selectedDoc.file_name} · Overall Confidence: {selectedDoc.overall_confidence}%
                </p>
              </div>

              <button
                onClick={() => setSelectedDoc(null)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white transition-colors"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              {modalLoading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-3">
                  <Spinner size="lg" label="Loading document verification audit trail..." />
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-6">
                    <DocumentFileViewer
                      docId={selectedDoc.id}
                      fileName={selectedDoc.file_name}
                      mimeType={selectedDoc.mime_type}
                    />
                  </div>
                  <div className="lg:col-span-6 flex flex-col gap-4">
                    <ConfidenceMeter value={selectedDoc.overall_confidence} />
                    {selectedDoc.ai_summary && (
                      <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-neutral-200 leading-relaxed">
                        <span className="font-semibold text-neutral-100 block mb-1">Verification Decision Summary:</span>
                        {selectedDoc.ai_summary}
                      </div>
                    )}
                    <ExtractedInfoGrid doc={selectedDoc} />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
