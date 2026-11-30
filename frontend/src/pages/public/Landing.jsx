import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  ShieldCheck,
  Award,
  Sparkles,
  ArrowRight,
  FileCheck2,
  Sliders,
  CheckCircle2,
  HelpCircle,
  Database,
  Cpu,
  Layers,
  Search,
  Lock,
  ChevronRight,
  Check
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';

export const Landing = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('EVALUATE');
  const [interactiveScore, setInteractiveScore] = useState(88);
  const [interactive12th, setInteractive12th] = useState(92);

  // Deterministic quick calculation preview
  const previewScholarship = Math.min(60, Math.max(20, Math.round((interactiveScore * 0.4) + (interactive12th * 0.25))));

  return (
    <div className="flex flex-col gap-16 py-4">
      {/* ========================================================
          HERO SECTION (Strictly reflects user's reference image)
          ======================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pt-2 pb-8">
        {/* Left Hero Column */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Top trust pill */}
          <div className="inline-flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center border border-white/15">
              <ShieldCheck className="w-4 h-4 text-[#FF5722]" />
            </div>
            <div className="flex flex-col text-xs">
              <span className="font-semibold text-neutral-200">2.4M+ Applications Processed</span>
              <span className="text-neutral-400 hover:text-white transition-colors cursor-pointer underline underline-offset-2">
                Read Verified Success Stories
              </span>
            </div>
          </div>

          {/* Headline */}
          <h1 className="font-serif text-5xl sm:text-6xl lg:text-7xl font-semibold tracking-tight leading-[1.08] text-neutral-100">
            Merit<span className="italic font-normal text-neutral-400">360</span>
          </h1>

          {/* Subtitle */}
          <p className="text-base sm:text-lg text-neutral-300 font-light max-w-xl leading-relaxed">
            Automated admission document verification and multi-factor scholarship recommendations.
            AI extracts and explains, while a transparent, deterministic rules engine calculates your exact percentage.
          </p>

          {/* Growth metric indicator */}
          <div className="flex items-center gap-4 text-xs text-neutral-400 pt-1">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px] font-bold">
                ✓
              </div>
              <span className="text-neutral-300 font-medium">99.4% Extraction Precision</span>
            </div>
            <span>/</span>
            <div className="flex items-center gap-1.5 text-neutral-300">
              <span className="text-amber-400">★ 4.9</span>
              <span>Student Trust Score</span>
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-wrap items-center gap-4 pt-3">
            {user ? (
              <Button
                variant="primary"
                size="lg"
                onClick={() => navigate(user.role === 'OFFICER' ? '/officer/queue' : user.role === 'ADMIN' ? '/admin/analytics' : '/student/dashboard')}
                icon={ArrowRight}
                iconPosition="right"
              >
                Go to Your Portal
              </Button>
            ) : (
              <>
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => navigate('/register')}
                  icon={ArrowRight}
                  iconPosition="right"
                >
                  Apply Now — It's Free
                </Button>
                <Link to="/login">
                  <Button variant="ghost" size="lg" className="border border-white/10 hover:border-white/20">
                    Explore Demo Portals ↗
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Right Interactive Hero Box (matches right widget in reference image) */}
        <div className="lg:col-span-5 flex flex-col items-center">
          {/* Avatar cluster and decorative sparkles */}
          <div className="flex items-center justify-center -space-x-3 mb-5 relative">
            <div className="w-12 h-12 rounded-full border-2 border-[#0D0E12] bg-neutral-700 flex items-center justify-center text-xs font-semibold text-white overflow-hidden shadow-lg">
              <img src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80" alt="Student" className="w-full h-full object-cover" />
            </div>
            <div className="w-12 h-12 rounded-full border-2 border-[#0D0E12] bg-neutral-600 flex items-center justify-center text-xs font-semibold text-white overflow-hidden shadow-lg">
              <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80" alt="Officer" className="w-full h-full object-cover" />
            </div>
            <div className="w-12 h-12 rounded-full border-2 border-[#0D0E12] bg-neutral-800 flex items-center justify-center text-xs font-semibold text-white overflow-hidden shadow-lg">
              <img src="https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=120&q=80" alt="Admin" className="w-full h-full object-cover" />
            </div>
            <div className="absolute -top-2 -right-4 w-5 h-5 text-purple-400">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>

          {/* Mode Pill Switcher (BUILD · TRAIN · DEPLOY aesthetic from reference image) */}
          <div className="flex items-center gap-2 p-1.5 rounded-full bg-[#181A22] border border-white/10 text-xs font-semibold mb-4">
            <button
              onClick={() => setActiveTab('VERIFY')}
              className={`px-4 py-1.5 rounded-full transition-all ${
                activeTab === 'VERIFY' ? 'bg-[#FF5722] text-white shadow-md' : 'text-neutral-400 hover:text-white'
              }`}
            >
              {activeTab === 'VERIFY' && <span className="inline-block w-1.5 h-1.5 rounded-full bg-white mr-1.5" />}
              VERIFY
            </button>
            <button
              onClick={() => setActiveTab('EVALUATE')}
              className={`px-4 py-1.5 rounded-full transition-all ${
                activeTab === 'EVALUATE' ? 'bg-[#FF5722] text-white shadow-md' : 'text-neutral-400 hover:text-white'
              }`}
            >
              {activeTab === 'EVALUATE' && <span className="inline-block w-1.5 h-1.5 rounded-full bg-white mr-1.5" />}
              EVALUATE
            </button>
            <button
              onClick={() => setActiveTab('POLICY')}
              className={`px-4 py-1.5 rounded-full transition-all ${
                activeTab === 'POLICY' ? 'bg-[#FF5722] text-white shadow-md' : 'text-neutral-400 hover:text-white'
              }`}
            >
              {activeTab === 'POLICY' && <span className="inline-block w-1.5 h-1.5 rounded-full bg-white mr-1.5" />}
              POLICY AI
            </button>
          </div>

          {/* Floating Cream Card (exact match to floating cream input card in reference image) */}
          <div className="w-full max-w-sm bg-[#FAF6EF] text-[#0D0E12] rounded-2xl p-5 shadow-2xl border border-[#DDD2C0] transition-all">
            <div className="flex items-center justify-between mb-3 text-xs text-neutral-500 font-medium">
              <span>Interactive Evaluation</span>
              <span className="text-[#FF5722] font-bold">Deterministic Engine</span>
            </div>

            {activeTab === 'EVALUATE' && (
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs font-semibold text-neutral-800">
                    <span>LPUNEST Score:</span>
                    <span className="text-[#FF5722]">{interactiveScore} / 100</span>
                  </div>
                  <input
                    type="range"
                    min="40"
                    max="100"
                    value={interactiveScore}
                    onChange={(e) => setInteractiveScore(Number(e.target.value))}
                    className="w-full accent-[#FF5722] h-1.5 bg-neutral-300 rounded-lg cursor-pointer"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs font-semibold text-neutral-800">
                    <span>12th Board Marks:</span>
                    <span className="text-[#FF5722]">{interactive12th}%</span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="100"
                    value={interactive12th}
                    onChange={(e) => setInteractive12th(Number(e.target.value))}
                    className="w-full accent-[#FF5722] h-1.5 bg-neutral-300 rounded-lg cursor-pointer"
                  />
                </div>

                <div className="mt-2 p-3 bg-white rounded-xl border border-neutral-200/80 flex items-center justify-between shadow-sm">
                  <div>
                    <span className="text-[11px] text-neutral-500 block uppercase font-medium">Calculated Scholarship</span>
                    <span className="text-xl font-bold text-neutral-900">{previewScholarship}% Tuition Waiver</span>
                  </div>
                  <Badge variant="verified" size="sm">Rule Slab 1</Badge>
                </div>
              </div>
            )}

            {activeTab === 'VERIFY' && (
              <div className="flex flex-col gap-3 text-xs text-neutral-700">
                <p className="font-medium text-neutral-900">LangGraph 8-Node Verification:</p>
                <div className="space-y-1.5 bg-white p-3 rounded-xl border border-neutral-200">
                  <div className="flex items-center gap-2 text-emerald-700 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> 10th & 12th Marks: Auto-Verified
                  </div>
                  <div className="flex items-center gap-2 text-neutral-600">
                    <CheckCircle2 className="w-3.5 h-3.5 text-neutral-400" /> DigiLocker API: Verified Hash
                  </div>
                  <div className="flex items-center gap-2 text-neutral-600">
                    <CheckCircle2 className="w-3.5 h-3.5 text-neutral-400" /> Tamper Analysis: Clear (0 Flags)
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'POLICY' && (
              <div className="flex flex-col gap-2 text-xs">
                <p className="text-neutral-700 font-medium">Ask Policy RAG (English, Hindi, Punjabi):</p>
                <div className="bg-white p-2.5 rounded-xl border border-neutral-200 text-neutral-600 italic">
                  "Does state sports representation qualify for Tier-1 waiver in B.Tech?"
                </div>
                <p className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
                  <Check className="w-3 h-3" /> Answer grounded with clause citation §4.2.1
                </p>
              </div>
            )}

            {/* Quick Action Pills in Cream Card */}
            <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-neutral-200">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neutral-200/80 text-[11px] font-medium text-neutral-800">
                <Cpu className="w-3 h-3 text-neutral-600" /> Rules Engine
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neutral-200/80 text-[11px] font-medium text-neutral-800">
                <Sparkles className="w-3 h-3 text-[#FF5722]" /> Gemini 1.5
              </span>
            </div>
          </div>

          {/* Partner & Tech Icon Row (Cloud/AWS/DigiLocker icons matching reference image bottom of widget) */}
          <div className="flex items-center gap-4 mt-5 opacity-75">
            <div className="w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-xs text-neutral-300 font-semibold" title="DigiLocker Mock">
              DL
            </div>
            <div className="w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-xs text-neutral-300 font-semibold" title="Google Gemini">
              AI
            </div>
            <div className="w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-xs text-neutral-300 font-semibold" title="Tesseract OCR">
              OCR
            </div>
            <div className="w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-xs text-neutral-300 font-semibold" title="Redis Celery">
              CEL
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          CORE DIFFERENTIATORS (Rules Engine vs Black Box AI)
          ======================================================== */}
      <section className="py-8 border-t border-white/10">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <Badge variant="ai" className="mb-3">Architectural Guarantee</Badge>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-neutral-100">
            Transparent Rules. Zero Hallucination.
          </h2>
          <p className="text-sm text-neutral-400 mt-2">
            Most platforms blindly delegate scoring to an LLM. LPU Merit360 strictly enforces mathematical certainty.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card hover className="flex flex-col gap-4">
            <div className="w-10 h-10 rounded-xl bg-[#FF5722]/15 text-[#FF5722] flex items-center justify-center">
              <Sliders className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold text-neutral-100">Deterministic Multi-Factor Engine</h3>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Scholarship percentage is calculated through auditable Python algorithms. Slabs for LPUNEST, 12th marks, sports, income, and social categories are editable by Admin.
            </p>
            <div className="mt-auto pt-3 border-t border-white/10 flex items-center text-xs text-[#FF5722] font-semibold gap-1">
              <span>Admin Configurable Slabs</span> <ChevronRight className="w-3.5 h-3.5" />
            </div>
          </Card>

          <Card hover className="flex flex-col gap-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold text-neutral-100">LangGraph 8-Node Verification</h3>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Intake, preprocessing, OCR, cross-validation, duplicate SHA-256 detection, DigiLocker lookup, and confidence scoring. High confidence auto-verifies; ambiguous cases route to human officers.
            </p>
            <div className="mt-auto pt-3 border-t border-white/10 flex items-center text-xs text-emerald-400 font-semibold gap-1">
              <span>Human-in-the-Loop Safeguard</span> <ChevronRight className="w-3.5 h-3.5" />
            </div>
          </Card>

          <Card hover className="flex flex-col gap-4">
            <div className="w-10 h-10 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold text-neutral-100">Multilingual Policy RAG</h3>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Grounded in official LPU scholarship brochures and admission guidelines. Answers students in English, Hindi, and Punjabi with precise section citations and zero guesswork.
            </p>
            <div className="mt-auto pt-3 border-t border-white/10 flex items-center text-xs text-purple-400 font-semibold gap-1">
              <span>Vector Grounded Citations</span> <ChevronRight className="w-3.5 h-3.5" />
            </div>
          </Card>
        </div>
      </section>

      {/* ========================================================
          ROLE PORTAL QUICK ACCESS (Direct Demo Testing)
          ======================================================== */}
      <section className="py-8 border-t border-white/10">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-neutral-100">
              Dedicated Role Workspaces
            </h2>
            <p className="text-xs text-neutral-400 mt-1">
              Each portal is strictly role-protected with customized workflows and real-time data.
            </p>
          </div>
          <Link to="/login">
            <Button variant="secondary" size="sm">
              View All Test Credentials
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Student Card */}
          <div className="p-6 rounded-2xl bg-[#14161E] border border-white/10 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-neutral-400">Portal 01</span>
              <Badge variant="verified">Student</Badge>
            </div>
            <h4 className="text-base font-semibold text-neutral-200">Student Hub</h4>
            <p className="text-xs text-neutral-400">
              Drag-and-drop document upload with live verification status, What-If simulator, and transparent scholarship breakdowns.
            </p>
            <div className="mt-auto pt-3">
              <Link to="/login?role=student">
                <Button variant="outline" size="sm" className="w-full">
                  Login as Demo Student
                </Button>
              </Link>
            </div>
          </div>

          {/* Officer Card */}
          <div className="p-6 rounded-2xl bg-[#14161E] border border-amber-500/20 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-neutral-400">Portal 02</span>
              <Badge variant="review">Officer</Badge>
            </div>
            <h4 className="text-base font-semibold text-neutral-200">Verification Officer</h4>
            <p className="text-xs text-neutral-400">
              Review queue displaying only flagged or medium-confidence documents. Side-by-side inspection viewer with problem field highlights.
            </p>
            <div className="mt-auto pt-3">
              <Link to="/login?role=officer">
                <Button variant="outline" size="sm" className="w-full">
                  Login as Demo Officer
                </Button>
              </Link>
            </div>
          </div>

          {/* Admin Card */}
          <div className="p-6 rounded-2xl bg-[#14161E] border border-purple-500/20 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-neutral-400">Portal 03</span>
              <Badge variant="ai">Admin</Badge>
            </div>
            <h4 className="text-base font-semibold text-neutral-200">University Admin</h4>
            <p className="text-xs text-neutral-400">
              Configure scholarship rule slabs, index official policy documents for chatbot RAG, view velocity analytics, and audit logs.
            </p>
            <div className="mt-auto pt-3">
              <Link to="/login?role=admin">
                <Button variant="outline" size="sm" className="w-full">
                  Login as Demo Admin
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
