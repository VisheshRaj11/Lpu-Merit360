import React from 'react';
import { Navbar } from './Navbar';
import { Award, ShieldCheck, CheckCircle2, Building2, Sparkles, BookOpen } from 'lucide-react';

export const FrameLayout = ({ children }) => {
  return (
    <div className="min-h-screen bg-[#F4EFE6] p-2 sm:p-5 lg:p-7 flex flex-col justify-between font-sans">
      {/* Outer Luxury Card Window */}
      <div className="w-full max-w-[1520px] mx-auto bg-[#FAF6EF] border border-[#E5DEC9] rounded-[28px] sm:rounded-[36px] shadow-2xl shadow-stone-900/10 overflow-hidden flex flex-col">
        {/* Top Navbar */}
        <Navbar />

        {/* Inner Obsidian Workspace Canvas */}
        <main className="flex-1 bg-[#0D0E12] text-neutral-100 p-4 sm:p-8 lg:p-10 relative overflow-hidden">
          {/* Subtle background ambient lights */}
          <div className="absolute -top-40 -left-40 w-96 h-96 bg-[#FF5722]/10 rounded-full blur-[100px] pointer-events-none" />
          <div className="absolute top-1/2 -right-40 w-96 h-96 bg-sky-500/5 rounded-full blur-[100px] pointer-events-none" />

          <div className="relative z-10 max-w-7xl mx-auto">
            {children}
          </div>
        </main>

        {/* Bottom Trust & Accreditation Bar (matches reference image footer) */}
        <footer className="bg-[#FAF6EF] border-t border-[#E5DEC9] py-5 px-6 sm:px-10">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-neutral-600">
            <div className="flex items-center gap-3">
              <span className="font-serif font-bold text-sm text-neutral-900 tracking-tight">LOVELY PROFESSIONAL UNIVERSITY</span>
              <span className="text-neutral-400">·</span>
              <span className="text-neutral-600 font-medium">LPU Merit360 Intelligence Platform</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-8 font-semibold tracking-wider text-[11px] text-neutral-700 uppercase">
              <span className="flex items-center gap-1.5 hover:text-black transition-colors">
                <Award className="w-3.5 h-3.5 text-[#FF5722]" /> NAAC A++ Accredited
              </span>
              <span className="flex items-center gap-1.5 hover:text-black transition-colors">
                <Building2 className="w-3.5 h-3.5 text-neutral-600" /> NIRF Top 30
              </span>
              <span className="flex items-center gap-1.5 hover:text-black transition-colors">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> UGC Approved
              </span>
              <span className="flex items-center gap-1.5 hover:text-black transition-colors">
                <BookOpen className="w-3.5 h-3.5 text-neutral-600" /> AICTE Recognized
              </span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};
