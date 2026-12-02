import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  Award,
  Sliders,
  CheckCircle2,
  AlertCircle,
  FileText,
  Calendar,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  TrendingUp,
  RefreshCw
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { LoadingPanel } from '../../components/ui/Spinner';

export const ScholarshipResult = () => {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [scholarship, setScholarship] = useState(null);
  const [roadmap, setRoadmap] = useState(null);

  const fetchScholarshipData = async () => {
    setLoading(true);
    try {
      const [scholRes, roadRes] = await Promise.all([
        api.get('/scholarships/my-result/'),
        api.get('/scholarships/roadmap/'),
      ]);
      setScholarship(scholRes.data);
      setRoadmap(roadRes.data);
    } catch (err) {
      console.error(err);
      toast.error('Sync Error', 'Could not fetch scholarship calculations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScholarshipData();
  }, []);

  return (
    <div className="max-w-5xl mx-auto py-4 flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <span className="text-xs font-semibold text-[#FF5722] tracking-wider uppercase">Scholarship Intelligence</span>
          <h1 className="font-sans text-2xl sm:text-4xl font-bold tracking-tight text-neutral-100 mt-1">
            Your Merit Scholarship Award
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Strictly computed by transparent, auditable Python rule engine v{scholarship?.rules_version || 1}.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/student/simulator">
            <Button variant="secondary" size="sm" icon={Sliders} className="text-xs">
              Test Simulator
            </Button>
          </Link>
          <Button variant="primary" size="sm" onClick={fetchScholarshipData} icon={RefreshCw} className="text-xs">
            Recalculate
          </Button>
        </div>
      </div>

      {loading ? (
        <LoadingPanel
          title="Calculating Merit Scholarship Breakdown..."
          subtitle="Evaluating deterministic rules engine slabs and semester roadmap."
        />
      ) : (
        <>
          {/* Main Award Banner Card */}
          <div className="p-8 rounded-3xl bg-gradient-to-br from-[#181A22] to-[#121419] border border-white/15 shadow-2xl relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex flex-col gap-3 max-w-lg z-10">
              <div className="inline-flex items-center gap-2">
                <Badge variant="verified">Rules Engine Validated</Badge>
                <span className="text-xs text-neutral-400">Institutional Policy 2026</span>
              </div>
              <h2 className="text-2xl font-bold text-neutral-100">
                Congratulations! You qualify for a {scholarship?.final_percentage}% Tuition Fee Waiver.
              </h2>
              <p className="text-xs text-neutral-300 leading-relaxed">
                {scholarship?.explanation_text || "Calculated using multi-factor entrance and academic performance metrics."}
              </p>
            </div>

            <div className="flex flex-col items-center justify-center p-6 bg-[#0D0E12]/80 backdrop-blur-md rounded-2xl border border-white/10 shrink-0 min-w-[220px] text-center z-10">
              <span className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">Approved Waiver</span>
              <span className="font-sans text-5xl sm:text-6xl font-bold text-[#FF5722] mt-1">
                {scholarship?.final_percentage}%
              </span>
              <span className="text-[11px] text-neutral-400 mt-1">Across 8 Program Semesters</span>
            </div>

            {/* Ambient background glow */}
            <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-[#FF5722]/15 rounded-full blur-[80px] pointer-events-none" />
          </div>

          {/* Missing Document Nudges */}
          {scholarship?.nudges && scholarship.nudges.length > 0 && (
            <div className="p-5 rounded-2xl bg-[#FAF6EF] text-[#0D0E12] border border-[#DDD2C0] shadow-xl flex flex-col gap-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-800">
                <Sparkles className="w-4 h-4 text-[#FF5722]" />
                <span>Opportunity to Unlock Higher Benefits</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {scholarship.nudges.map((nudge, idx) => (
                  <div key={idx} className="p-3 bg-white rounded-xl border border-neutral-300 flex flex-col gap-1">
                    <span className="text-xs font-bold text-neutral-900">{nudge.title}</span>
                    <p className="text-xs text-neutral-600">{nudge.description}</p>
                    <Link to={`/student/upload?reupload=${nudge.action_type}`} className="mt-1 text-xs font-semibold text-[#FF5722] hover:underline flex items-center gap-1">
                      <span>Upload to claim bonus</span> <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Transparent Itemized Breakdown Table */}
          <Card className="flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="text-base font-semibold text-neutral-100">Transparent Itemized Breakdown</h3>
                <p className="text-xs text-neutral-400">Deterministic trace of contributing rules and weights</p>
              </div>
              <span className="text-xs font-mono text-neutral-400">Rule Engine v{scholarship?.rules_version}</span>
            </div>

            <div className="overflow-x-auto max-h-[300px] section-scroll">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-[#121419] z-10">
                  <tr className="border-b border-white/10 text-neutral-400 uppercase tracking-wider">
                    <th className="py-2.5 px-3">Evaluation Factor</th>
                    <th className="py-2.5 px-3">Student Input</th>
                    <th className="py-2.5 px-3">Policy Band Description</th>
                    <th className="py-2.5 px-3 text-right">Contribution</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {scholarship?.calculated_breakdown?.map((item, idx) => (
                    <tr key={idx} className="hover:bg-white/5 transition-colors">
                      <td className="py-3 px-3 font-semibold text-neutral-200">{item.factor}</td>
                      <td className="py-3 px-3 text-neutral-300">{item.input_value}</td>
                      <td className="py-3 px-3 text-neutral-400">{item.description}</td>
                      <td className="py-3 px-3 text-right font-bold text-emerald-400">+{item.contribution}%</td>
                    </tr>
                  ))}
                  <tr className="bg-white/5 font-semibold text-neutral-100">
                    <td colSpan={3} className="py-3 px-3">Total Calculated Waiver (Ceiling Capped at 60%)</td>
                    <td className="py-3 px-3 text-right text-base text-[#FF5722] font-bold">
                      {scholarship?.final_percentage}%
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>

          {/* Semester Retention Roadmap */}
          {roadmap && (
            <Card className="flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <h3 className="text-base font-semibold text-neutral-100">Semester Retention & Renewal Roadmap</h3>
                  <p className="text-xs text-neutral-400">Criteria required to retain your {roadmap.current_waiver}% waiver in future semesters</p>
                </div>
                <Badge variant="verified">Min CGPA {roadmap.retention_cgpa}</Badge>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-h-[300px] section-scroll pr-1">
                {roadmap.semesters?.map((sem, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex flex-col gap-1.5 text-xs">
                    <span className="font-semibold text-neutral-200">{sem.semester}</span>
                    <span className="text-[#FF5722] font-bold">{sem.waiver_percentage}% Waiver</span>
                    <span className="text-neutral-400">Req: CGPA ≥ {sem.min_cgpa_required}</span>
                    <span className="text-neutral-500">Attendance: {sem.attendance_requirement}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
};
