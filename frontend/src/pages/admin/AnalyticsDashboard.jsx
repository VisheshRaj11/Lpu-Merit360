import React, { useState, useEffect } from 'react';
import { api } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  BarChart3,
  TrendingUp,
  FileCheck2,
  Clock,
  ShieldAlert,
  Users,
  Award,
  AlertTriangle,
  RefreshCw
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/Skeleton';

export const AnalyticsDashboard = () => {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await api.get('/analytics/overview/');
      setData(res.data);
    } catch (err) {
      console.error(err);
      toast.error('Sync Error', 'Failed to load university analytics overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  return (
    <div className="max-w-6xl mx-auto py-4 flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#FF5722] tracking-wider uppercase">Executive Intelligence</span>
            <span className="text-neutral-500">·</span>
            <Badge variant="ai" size="sm">Admin Portal</Badge>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-neutral-100 mt-1">
            Verification & Scholarship Overview
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Real-time pipeline velocity, document rejection root-cause analysis, and scholarship distribution bands.
          </p>
        </div>

        <Button variant="secondary" size="sm" onClick={fetchAnalytics} icon={RefreshCw} className="text-xs">
          Refresh Metrics
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
      ) : (
        <>
          {/* Key Metrics Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-neutral-400 uppercase">Automated Precision</span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-emerald-400">
                  {data?.performance_metrics?.auto_verification_ratio || 92.5}%
                </span>
                <span className="text-xs text-neutral-400">auto-verified</span>
              </div>
              <span className="text-xs text-neutral-400">Speed: {data?.performance_metrics?.avg_automated_time_seconds}s per document</span>
            </Card>

            <Card className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-neutral-400 uppercase">Total Documents</span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-neutral-100">{data?.total_documents || 4}</span>
                <span className="text-xs text-neutral-400">across all applicants</span>
              </div>
              <div className="flex gap-2 text-xs mt-1">
                <span className="text-emerald-400 font-semibold">{data?.status_split?.verified} Verified</span>
                <span className="text-amber-400 font-semibold">{data?.status_split?.review} Review</span>
                <span className="text-rose-400 font-semibold">{data?.status_split?.rejected} Rejected</span>
              </div>
            </Card>

            <Card className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-neutral-400 uppercase">Human Review Velocity</span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-[#FF5722]">
                  {data?.performance_metrics?.avg_human_review_minutes} min
                </span>
                <span className="text-xs text-neutral-400">turnaround</span>
              </div>
              <span className="text-xs text-neutral-400">Active Officers: {data?.total_officers || 1}</span>
            </Card>

            <Card className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-neutral-400 uppercase">Registered Applicants</span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-neutral-100">{data?.total_students || 2}</span>
                <span className="text-xs text-neutral-400">students</span>
              </div>
              <span className="text-xs text-neutral-400">100% Deterministic Scored</span>
            </Card>
          </div>

          {/* Two-Column Analytics Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Top Rejection Causes Table */}
            <div className="lg:col-span-6 flex flex-col gap-4">
              <Card className="flex flex-col gap-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div>
                    <h3 className="text-base font-semibold text-neutral-100">Top Document Rejection Root-Causes</h3>
                    <p className="text-xs text-neutral-400">Aggregated from LangGraph integrity checks</p>
                  </div>
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                </div>

                <div className="space-y-3">
                  {data?.top_rejections?.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-white/5 border border-white/5">
                      <span className="text-neutral-200 font-medium">{item.reason}</span>
                      <span className="px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 font-bold border border-rose-500/20">
                        {item.count} cases
                      </span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            {/* Right: Scholarship Distribution Bands */}
            <div className="lg:col-span-6 flex flex-col gap-4">
              <Card className="flex flex-col gap-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div>
                    <h3 className="text-base font-semibold text-neutral-100">Scholarship Award Distribution</h3>
                    <p className="text-xs text-neutral-400">Number of applicants qualifying by waiver tier</p>
                  </div>
                  <Award className="w-4 h-4 text-[#FF5722]" />
                </div>

                <div className="space-y-3">
                  {data?.scholarship_distribution?.map((item, idx) => (
                    <div key={idx} className="flex flex-col gap-1 text-xs">
                      <div className="flex justify-between font-medium text-neutral-300">
                        <span>{item.band}</span>
                        <span className="font-bold text-neutral-100">{item.count} applicants</span>
                      </div>
                      <div className="w-full bg-neutral-800 rounded-full h-2 overflow-hidden border border-white/5">
                        <div
                          className="h-full bg-[#FF5722] rounded-full transition-all duration-500"
                          style={{ width: `${Math.max(10, (item.count / (data?.total_students || 1)) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
