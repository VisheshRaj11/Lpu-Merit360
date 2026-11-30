import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  FileCheck2,
  Award,
  Sliders,
  MessageSquare,
  ShieldAlert,
  BarChart3,
  LogOut,
  User,
  Menu,
  X,
  Sparkles,
  ChevronRight
} from 'lucide-react';
import { Button } from '../ui/Button';

export const Navbar = () => {
  const { user, logout, isStudent, isOfficer, isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path) => location.pathname === path;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="w-full bg-[#FAF6EF] border-b border-[#E5DEC9] px-4 sm:px-8 py-3.5 transition-colors">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Brand / Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-[#0D0E12] flex items-center justify-center text-white font-serif font-bold text-lg shadow-sm group-hover:scale-105 transition-transform">
            M
          </div>
          <div className="flex items-center text-xs font-medium text-neutral-600 gap-1.5">
            <span className="text-neutral-400">/</span>
            <span className="text-neutral-800 font-semibold tracking-wide">LPU Admissions</span>
            <span className="text-neutral-400">/</span>
            <span className="text-[#FF5722] font-bold">Merit360</span>
          </div>
        </Link>

        {/* Center Nav Links - Desktop */}
        <nav className="hidden md:flex items-center gap-1.5 bg-neutral-200/60 p-1 rounded-full border border-neutral-300/60 text-xs font-medium text-neutral-700">
          <Link
            to="/"
            className={`px-3.5 py-1.5 rounded-full transition-all ${
              isActive('/') ? 'bg-[#0D0E12] text-white shadow-sm' : 'hover:text-black'
            }`}
          >
            Overview
          </Link>

          {isStudent && (
            <>
              <Link
                to="/student/dashboard"
                className={`px-3.5 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
                  isActive('/student/dashboard') ? 'bg-[#0D0E12] text-white shadow-sm' : 'hover:text-black'
                }`}
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                <span>Verification Hub</span>
              </Link>
              <Link
                to="/student/scholarship"
                className={`px-3.5 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
                  isActive('/student/scholarship') ? 'bg-[#0D0E12] text-white shadow-sm' : 'hover:text-black'
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>Scholarship</span>
              </Link>
              <Link
                to="/student/simulator"
                className={`px-3.5 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
                  isActive('/student/simulator') ? 'bg-[#0D0E12] text-white shadow-sm' : 'hover:text-black'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>What-If Simulator</span>
              </Link>
              <Link
                to="/student/schemes"
                className={`px-3.5 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
                  isActive('/student/schemes') ? 'bg-[#0D0E12] text-white shadow-sm' : 'hover:text-black'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>External Schemes</span>
              </Link>
            </>
          )}

          {isOfficer && (
            <Link
              to="/officer/queue"
              className={`px-3.5 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
                isActive('/officer/queue') ? 'bg-[#0D0E12] text-white shadow-sm' : 'hover:text-black'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
              <span>Officer Review Queue</span>
            </Link>
          )}

          {isAdmin && (
            <>
              <Link
                to="/admin/analytics"
                className={`px-3.5 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
                  isActive('/admin/analytics') ? 'bg-[#0D0E12] text-white shadow-sm' : 'hover:text-black'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Analytics</span>
              </Link>
              <Link
                to="/admin/rules"
                className={`px-3.5 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
                  isActive('/admin/rules') ? 'bg-[#0D0E12] text-white shadow-sm' : 'hover:text-black'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Rules Engine</span>
              </Link>
              <Link
                to="/admin/policies"
                className={`px-3.5 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
                  isActive('/admin/policies') ? 'bg-[#0D0E12] text-white shadow-sm' : 'hover:text-black'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Policy RAG</span>
              </Link>
            </>
          )}
        </nav>

        {/* Right CTA / User controls */}
        <div className="flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-2.5">
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-xs font-semibold text-neutral-800 leading-tight">{user.full_name}</span>
                <span className="text-[10px] tracking-wide font-medium text-[#FF5722] uppercase">{user.role}</span>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleLogout}
                icon={LogOut}
                className="!bg-[#0D0E12] !text-white hover:!bg-black text-xs"
              >
                Sign out
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login">
                <Button variant="ghost" size="sm" className="!text-neutral-800 hover:!text-black text-xs">
                  Log in
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="dark" size="sm" className="text-xs">
                  Get Started — Free
                </Button>
              </Link>
            </div>
          )}

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-1.5 text-neutral-800 hover:bg-neutral-200 rounded-lg"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden mt-3 pt-3 border-t border-neutral-300 flex flex-col gap-2">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="px-3 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-200 rounded-lg"
          >
            Overview
          </Link>
          {isStudent && (
            <>
              <Link
                to="/student/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-200 rounded-lg"
              >
                Verification Hub
              </Link>
              <Link
                to="/student/scholarship"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-200 rounded-lg"
              >
                Scholarship Result
              </Link>
              <Link
                to="/student/simulator"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-200 rounded-lg"
              >
                What-If Simulator
              </Link>
              <Link
                to="/student/schemes"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-200 rounded-lg"
              >
                External Schemes
              </Link>
            </>
          )}
          {isOfficer && (
            <Link
              to="/officer/queue"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-200 rounded-lg"
            >
              Officer Review Queue
            </Link>
          )}
          {isAdmin && (
            <>
              <Link
                to="/admin/analytics"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-200 rounded-lg"
              >
                Analytics
              </Link>
              <Link
                to="/admin/rules"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-200 rounded-lg"
              >
                Rules Engine
              </Link>
              <Link
                to="/admin/policies"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-200 rounded-lg"
              >
                Policy Assistant
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  );
};
