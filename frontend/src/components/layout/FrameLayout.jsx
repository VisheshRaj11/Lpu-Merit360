import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Award, ShieldCheck, Building2, BookOpen } from 'lucide-react';

export const FrameLayout = ({ children }) => {
  const mainRef = useRef(null);
  const { pathname } = useLocation();

  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [pathname]);

  return (
    <div className="min-h-screen lg:h-screen bg-[#F4EFE6] p-1.5 sm:p-4 lg:p-5 flex flex-col justify-between font-sans selection:bg-[#FF5722] selection:text-white">
      {/* Outer Luxury Cream Card Window with strict rounded corner clipping */}
      <div className="w-full max-w-[1520px] mx-auto bg-[#FAF6EF] border border-[#E5DEC9] rounded-2xl sm:rounded-[32px] lg:rounded-[36px] shadow-2xl shadow-stone-900/10 overflow-hidden flex flex-col flex-1 min-h-[calc(100vh-12px)] sm:min-h-[calc(100vh-32px)] lg:h-full">
        {/* Sticky Top Cream Navbar cleanly clipped inside outer frame */}
        <Navbar />

        {/* Inner Obsidian Workspace Canvas (Internally scrollable so rounded frame corners stay crisp) */}
        <main
          ref={mainRef}
          className="flex-1 bg-[#0D0E12] text-neutral-100 py-5 sm:py-8 relative overflow-y-auto overflow-x-hidden section-scroll"
        >
          {/* Subtle ambient lights */}
          <div className="absolute -top-40 -left-40 w-72 sm:w-96 h-72 sm:h-96 bg-[#FF5722]/12 rounded-full blur-[110px] pointer-events-none" />
          <div className="absolute top-1/2 -right-40 w-72 sm:w-96 h-72 sm:h-96 bg-sky-500/8 rounded-full blur-[110px] pointer-events-none" />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 w-full">
            {children}
          </div>
        </main>

        {/* Bottom Trust & Accreditation Bar */}
        <footer className="bg-[#FAF6EF] border-t border-[#E5DEC9] py-3 sm:py-3.5 px-4 sm:px-8 shrink-0">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-2.5 text-xs text-neutral-600">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-center sm:text-left">
              <span className="font-bold text-xs sm:text-sm text-neutral-900 tracking-tight">
                LOVELY PROFESSIONAL UNIVERSITY
              </span>
              <span className="hidden sm:inline text-neutral-400">·</span>
              <span className="text-neutral-600 font-medium text-[11px] sm:text-xs">
                LPU Merit360 Intelligence Platform
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 font-semibold tracking-wider text-[10px] sm:text-[11px] text-neutral-700 uppercase">
              <span className="flex items-center gap-1 hover:text-black transition-colors">
                <Award className="w-3.5 h-3.5 text-[#FF5722]" /> NAAC A++
              </span>
              <span className="flex items-center gap-1 hover:text-black transition-colors">
                <Building2 className="w-3.5 h-3.5 text-neutral-600" /> NIRF Top 30
              </span>
              <span className="flex items-center gap-1 hover:text-black transition-colors">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> UGC Approved
              </span>
              <span className="flex items-center gap-1 hover:text-black transition-colors">
                <BookOpen className="w-3.5 h-3.5 text-neutral-600" /> AICTE Recognized
              </span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};
