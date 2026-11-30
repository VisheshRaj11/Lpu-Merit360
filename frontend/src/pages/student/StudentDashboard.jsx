import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, api } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  FileCheck2,
  Award,
  Sliders,
  Upload,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  ExternalLink,
  HelpCircle,
  FileText
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { ConfidenceMeter } from '../../components/ui/ConfidenceMeter';
import { Skeleton } from '../../components/ui/Skeleton';

export const StudentDashboard = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [application, setApplication] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [scholarship, setScholarship] = useState(null);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [appRes, docsRes, scholRes] = await Promise.allSettled([
        api.get('/applications/my-application/'),
        api.get('/documents/my-documents/'),
        api.get('/scholarships/my-result/'),
      ]);

      if (appRes.status === 'fulfilled') setApplication(appRes.value.data);
      if (docsRes.status === 'fulfilled') setDocuments(docsRes.value.data || []);
      if (scholRes.status === 'fulfilled') setScholarship(scholRes.value.data);
    } catch (err) {
      console.error(err);
      toast.error('Sync Error', 'Could not fetch current application records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Compute status summary
  const totalDocs = documents.length;
  const verifiedDocs = documents.filter((d) => d.status === 'VERIFIED').length;
  const reviewDocs = documents.filter((d) => d.status === 'REVIEW').length;
  const rejectedDocs = documents.filter((d) => d.status === 'REJECTED').length;
  const pendingDocs = documents.filter((d) => d.status === 'PROCESSING' || d.status === 'PENDING').length;

  return (
    <div className="flex flex-col gap-8 py-2">
      {/* Top Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-[#FF5722] tracking-wider uppercase">Applicant Workspace</span>
            <span className="text-neutral-500">·</span>
            <span className="text-xs text-neutral-400">Application #{application?.application_number || 'Pending Submission'}</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-neutral-100">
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
            onClick={fetchDashboardData}
            icon={RefreshCw}
            className="text-xs"
          >
            Refresh Status
          </Button>
          <Link to="/student/upload">
            <Button
              variant="primary"
              size="sm"
              icon={Upload}
              className="text-xs"
            >
              Upload Documents
            </Button>
          </Link>
        </div>
      </div>

      {/* Progress Stepper Banner */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#14161E] border border-white/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center font-bold shrink-0">
            <FileCheck2 className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-neutral-200">
              Application Pipeline: {verifiedDocs === totalDocs && totalDocs > 0 ? 'Verification Complete' : 'Verification In Progress'}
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
          <span className="text-xs font-semibold text-neutral-400 uppercase">External Schemes</span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-purple-400">3 Matches</span>
          </div>
          <Link to="/student/schemes" className="text-xs text-[#FF5722] hover:underline flex items-center gap-1 mt-1">
            <span>Unlock up to ₹50,000 extra</span> <ArrowRight className="w-3 h-3" />
          </Link>
        </Card>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Document Verification Status Table */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-neutral-100">Document Verification Center</h2>
              <p className="text-xs text-neutral-400">LangGraph automated pipeline with human officer review</p>
            </div>
            <Link to="/student/upload">
              <Button variant="outline" size="sm" icon={Upload} className="text-xs">
                Upload New
              </Button>
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full rounded-2xl" />
              <Skeleton className="h-20 w-full rounded-2xl" />
              <Skeleton className="h-20 w-full rounded-2xl" />
            </div>
          ) : documents.length === 0 ? (
            <Card className="text-center py-12 flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-white/5 text-neutral-400 flex items-center justify-center">
                <FileText className="w-6 h-6" />
              </div>
              <h4 className="text-base font-semibold text-neutral-200">No Documents Uploaded Yet</h4>
              <p className="text-xs text-neutral-400 max-w-sm">
                Upload your 10th marksheet, 12th marksheet, and entrance scorecard to trigger automatic verification.
              </p>
              <Link to="/student/upload" className="mt-2">
                <Button variant="primary" size="sm" icon={Upload}>
                  Upload Documents Now
                </Button>
              </Link>
            </Card>
          ) : (
            <div className="flex flex-col gap-3">
              {documents.map((doc) => (
                <div
                  key={doc.id || doc._id}
                  className="p-4 rounded-2xl bg-[#14161E] border border-white/10 hover:border-white/20 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center shrink-0 mt-0.5">
                      <FileCheck2 className="w-5 h-5 text-neutral-300" />
                    </div>
                    <div className="flex flex-col gap-1">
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

                      <div className="flex items-center gap-3 text-xs text-neutral-400">
                        <span>SHA: {doc.file_hash ? `${doc.file_hash.substring(0, 8)}...` : 'Computed'}</span>
                        <span>·</span>
                        <span>Uploaded: {doc.created_at ? new Date(doc.created_at).toLocaleDateString() : 'Today'}</span>
                      </div>

                      {doc.rejection_reason && (
                        <p className="text-xs text-rose-400 mt-1 font-medium bg-rose-500/10 p-2 rounded-lg border border-rose-500/20">
                          Reason: {doc.rejection_reason}
                        </p>
                      )}

                      {doc.status === 'REVIEW' && doc.ai_summary && (
                        <p className="text-xs text-amber-300 mt-1 bg-amber-500/10 p-2 rounded-lg border border-amber-500/20">
                          Officer Note: {doc.ai_summary}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Confidence meter & Actions */}
                  <div className="flex flex-col items-start sm:items-end gap-2 shrink-0 min-w-[160px]">
                    <ConfidenceMeter
                      value={doc.confidence_score || (doc.status === 'VERIFIED' ? 95 : 62)}
                      size="sm"
                      className="w-full sm:w-44"
                    />

                    {doc.status === 'REJECTED' && (
                      <Link to={`/student/upload?reupload=${doc.document_type}`}>
                        <Button variant="danger" size="sm" className="text-xs">
                          Re-Upload Document
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              ))}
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
              <span className="font-serif text-5xl font-bold text-[#FF5722] mt-1">
                {scholarship?.final_percentage ?? 0}%
              </span>
              <span className="text-xs text-neutral-300 mt-1">Applicable across 8 semesters</span>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/10 text-xs">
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
    </div>
  );
};
