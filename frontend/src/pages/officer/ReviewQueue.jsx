import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  ShieldAlert,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Eye,
  RefreshCw,
  FileCheck2,
  AlertTriangle
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { ConfidenceMeter } from '../../components/ui/ConfidenceMeter';
import { LoadingPanel } from '../../components/ui/Spinner';

export const ReviewQueue = () => {
  const toast = useToast();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('REVIEW');
  const [docTypeFilter, setDocTypeFilter] = useState('');

  const fetchQueue = async () => {
    setLoading(true);
    try {
      const res = await api.get('/verification/queue/', {
        params: {
          status: statusFilter,
          doc_type: docTypeFilter || undefined,
        }
      });
      setDocuments(res.data);
    } catch (err) {
      console.error(err);
      toast.error('Sync Error', 'Failed to load officer verification queue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, [statusFilter, docTypeFilter]);

  return (
    <div className="max-w-6xl mx-auto py-4 flex flex-col gap-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-amber-500 tracking-wider uppercase">Human-In-The-Loop Governance</span>
            <span className="text-neutral-500">·</span>
            <Badge variant="review" size="sm">Officer Review Portal</Badge>
          </div>
          <h1 className="font-sans text-2xl sm:text-4xl font-bold tracking-tight text-neutral-100 mt-1">
            Flagged Document Review Queue
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Review only ambiguous (50% - 84% confidence) or flagged documents. AI assists, but human officers make the final call.
          </p>
        </div>

        <Button variant="secondary" size="sm" onClick={fetchQueue} icon={RefreshCw} className="text-xs">
          Refresh Queue
        </Button>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-[#14161E] p-4 rounded-2xl border border-white/10">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold text-neutral-400 uppercase">Status:</span>
          {['REVIEW', 'VERIFIED', 'REJECTED', 'ALL'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                statusFilter === st
                  ? 'bg-[#FF5722] text-white shadow-sm'
                  : 'bg-white/5 text-neutral-300 hover:bg-white/10 border border-white/5'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <select
            value={docTypeFilter}
            onChange={(e) => setDocTypeFilter(e.target.value)}
            className="bg-[#181A22] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-neutral-200 focus:outline-none focus:border-[#FF5722]"
          >
            <option value="">All Document Types</option>
            <option value="10TH_MARKSHEET">10th Marksheet</option>
            <option value="12TH_MARKSHEET">12th Marksheet</option>
            <option value="ID_PROOF">ID Proof</option>
            <option value="CATEGORY_CERTIFICATE">Category Certificate</option>
          </select>
        </div>
      </div>

      {/* Document Queue Table / Cards */}
      {loading ? (
        <LoadingPanel
          title="Loading Officer Verification Queue..."
          subtitle="Fetching flagged applicant uploads and confidence breakdowns."
        />
      ) : documents.length === 0 ? (
        <Card className="text-center py-16 flex flex-col items-center gap-3">
          <CheckCircle2 className="w-12 h-12 text-emerald-400" />
          <h3 className="text-lg font-semibold text-neutral-200">Officer Queue is Clear!</h3>
          <p className="text-xs text-neutral-400 max-w-sm">
            There are currently no documents pending officer inspection under the selected filter.
          </p>
        </Card>
      ) : (
        <div className="flex flex-col gap-3 max-h-[560px] section-scroll pr-1.5">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="p-5 rounded-2xl bg-[#14161E] border border-white/10 hover:border-white/20 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center shrink-0 mt-0.5">
                  <FileCheck2 className="w-5 h-5 text-neutral-300" />
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-sm font-bold text-neutral-100">{doc.applicant_name}</span>
                    <span className="text-xs text-neutral-400 font-mono">({doc.application_number})</span>
                    <Badge
                      variant={
                        doc.status === 'VERIFIED'
                          ? 'verified'
                          : doc.status === 'REVIEW'
                          ? 'review'
                          : 'rejected'
                      }
                      size="sm"
                    >
                      {doc.status}
                    </Badge>
                  </div>

                  <p className="text-xs text-neutral-300 font-medium">
                    {doc.document_type_display} · File: <span className="text-neutral-400">{doc.file_name}</span>
                  </p>

                  {/* Flag chips */}
                  {doc.flags && doc.flags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {doc.flags.map((flag, fIdx) => (
                        <span key={fIdx} className="px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-[10px] font-semibold text-amber-400">
                          {flag}
                        </span>
                      ))}
                    </div>
                  )}

                  {doc.ai_summary && (
                    <p className="text-xs text-amber-300/90 mt-1 bg-amber-500/5 p-2 rounded-lg border border-amber-500/15">
                      AI Flag Summary: {doc.ai_summary}
                    </p>
                  )}
                </div>
              </div>

              {/* Right column: Confidence meter & Inspect button */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 shrink-0">
                <ConfidenceMeter value={doc.overall_confidence} size="sm" className="w-44" />
                <Link to={`/officer/inspect/${doc.id}`}>
                  <Button
                    variant={doc.status === 'REVIEW' ? 'primary' : 'secondary'}
                    size="sm"
                    icon={Eye}
                    className="text-xs"
                  >
                    {doc.status === 'REVIEW' ? 'Inspect & Decide' : 'View Record'}
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
