import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Sliders,
  ChevronRight,
  Check
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';

export const Landing = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex flex-col gap-12 sm:gap-14 py-2">
      {/* ========================================================
          HERO SECTION (Left Intro + Right Verification Illustration)
          ======================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center pt-2 pb-6">
        {/* Left Hero Column */}
        <div className="lg:col-span-6 flex flex-col gap-5">
          <div className="inline-flex items-center gap-3 self-start">
            <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center border border-white/15">
              <ShieldCheck className="w-4 h-4 text-[#FF5722]" />
            </div>
            <div className="flex flex-col text-xs">
              <span className="font-semibold text-neutral-200">2.4M+ Applications Processed</span>
              <span className="text-neutral-400">LPU Transparent Admission Intelligence</span>
            </div>
          </div>

          <h1 className="font-sans text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.08] text-neutral-100">
            Merit<span className="font-normal text-neutral-400">360</span>
          </h1>

          <p className="text-sm sm:text-base text-neutral-300 font-normal max-w-xl leading-relaxed">
            Automated admission document verification and multi-factor scholarship recommendations.
            AI extracts and explains, while a transparent, deterministic rules engine calculates your exact percentage.
          </p>

          <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-400 pt-1">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px] font-bold">
                <Check className="w-3.5 h-3.5" />
              </div>
              <span className="text-neutral-300 font-medium">5-Signal Document Scoring</span>
            </div>
            <span>/</span>
            <div className="flex items-center gap-1.5 text-neutral-300">
              <span className="text-[#FF5722] font-bold">100%</span>
              <span>Deterministic Scholarship Engine</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            {user ? (
              <Button
                variant="primary"
                size="lg"
                onClick={() =>
                  navigate(
                    user.role === 'OFFICER'
                      ? '/officer/queue'
                      : user.role === 'ADMIN'
                      ? '/admin/analytics'
                      : '/student/dashboard'
                  )
                }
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
                    Explore Demo Portals
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Right Hero Column: Transparent PNG Verification Illustration */}
        <div className="lg:col-span-6 flex items-center justify-center lg:justify-end relative">
          <div className="relative w-full max-w-lg flex items-center justify-center">
            <div className="absolute inset-8 bg-gradient-to-tr from-[#FF5722]/15 via-emerald-500/10 to-sky-500/15 rounded-full blur-3xl pointer-events-none" />
            <img
              src="/hero-verification.png"
              alt="LPU Merit360 Automated Document Verification Successful"
              className="relative z-10 w-full h-auto object-contain drop-shadow-[0_24px_40px_rgba(0,0,0,0.6)]"
            />
          </div>
        </div>
      </section>

      {/* CORE DIFFERENTIATORS */}
      <section className="py-8 border-t border-white/10">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <Badge variant="ai" className="mb-3">Architectural Guarantee</Badge>
          <h2 className="font-sans text-2xl sm:text-3xl font-bold tracking-tight text-neutral-100">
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
            <p className="text-xs text-neutral-400 leading-relaxed max-h-24 section-scroll">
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
            <p className="text-xs text-neutral-400 leading-relaxed max-h-24 section-scroll">
              Intake, preprocessing, OCR, cross-validation, duplicate SHA-256 detection, DigiLocker lookup, and multi-signal confidence scoring. Ambiguous cases route to human officers.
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
            <p className="text-xs text-neutral-400 leading-relaxed max-h-24 section-scroll">
              Grounded in official LPU scholarship brochures and admission guidelines. Answers students in English, Hindi, and Punjabi with precise section citations.
            </p>
            <div className="mt-auto pt-3 border-t border-white/10 flex items-center text-xs text-purple-400 font-semibold gap-1">
              <span>Vector Grounded Citations</span> <ChevronRight className="w-3.5 h-3.5" />
            </div>
          </Card>
        </div>
      </section>

      {/* ROLE PORTAL QUICK ACCESS */}
      <section className="py-8 border-t border-white/10">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="font-sans text-2xl sm:text-3xl font-bold tracking-tight text-neutral-100">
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
