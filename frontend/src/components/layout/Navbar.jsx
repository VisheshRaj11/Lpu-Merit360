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
  FileText,
  Upload,
  History,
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
    setMobileMenuOpen(false);
    logout();
    navigate('/login');
  };

  return (
    <header className="w-full bg-[#FAF6EF]/95 backdrop-blur-md border-b border-[#E5DEC9] px-3.5 sm:px-8 py-3 transition-colors sticky top-0 z-50 shadow-sm rounded-t-2xl sm:rounded-t-[32px] lg:rounded-t-[36px]">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Brand / Logo */}
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-lg bg-[#0D0E12] flex items-center justify-center text-white font-serif font-bold text-base shadow-sm group-hover:scale-105 transition-transform flex-shrink-0">
            M
          </div>
          <div className="flex items-center text-xs font-medium text-neutral-600 gap-1.5">
            <span className="text-neutral-400">/</span>
            <span className="text-neutral-800 font-semibold tracking-wide">LPU Admissions</span>
            <span className="text-neutral-400 hidden xs:inline">/</span>
            <span className="text-[#FF5722] font-bold hidden xs:inline">Merit360</span>
          </div>
        </Link>

        {/* Center Nav Links - Desktop (md and above) */}
        <nav className="hidden lg:flex items-center gap-1 bg-neutral-200/60 p-1 rounded-full border border-neutral-300/60 text-xs font-medium text-neutral-700">
          <Link
            to="/"
            className={`px-3 py-1.5 rounded-full transition-all ${
              isActive('/') ? 'bg-[#0D0E12] text-white shadow-sm' : 'hover:text-black'
            }`}
          >
            Overview
          </Link>

          {isStudent && (
            <>
              <Link
                to="/student/dashboard"
                className={`px-3 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
                  isActive('/student/dashboard') ? 'bg-[#0D0E12] text-white shadow-sm' : 'hover:text-black'
                }`}
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                <span>Verification</span>
              </Link>
              <Link
                to="/student/application"
                className={`px-3 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
                  isActive('/student/application') ? 'bg-[#0D0E12] text-white shadow-sm' : 'hover:text-black'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Application</span>
              </Link>
              <Link
                to="/student/scholarship"
                className={`px-3 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
                  isActive('/student/scholarship') ? 'bg-[#0D0E12] text-white shadow-sm' : 'hover:text-black'
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>Scholarship</span>
              </Link>
              <Link
                to="/student/simulator"
                className={`px-3 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
                  isActive('/student/simulator') ? 'bg-[#0D0E12] text-white shadow-sm' : 'hover:text-black'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Simulator</span>
              </Link>
              <Link
                to="/student/schemes"
                className={`px-3 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
                  isActive('/student/schemes') ? 'bg-[#0D0E12] text-white shadow-sm' : 'hover:text-black'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Schemes</span>
              </Link>
              <Link
                to="/student/chatbot"
                className={`px-3 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
                  isActive('/student/chatbot') ? 'bg-[#0D0E12] text-white shadow-sm' : 'hover:text-black'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Policy AI</span>
              </Link>
            </>
          )}

          {isOfficer && (
            <Link
              to="/officer/queue"
              className={`px-3 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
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
                className={`px-3 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
                  isActive('/admin/analytics') ? 'bg-[#0D0E12] text-white shadow-sm' : 'hover:text-black'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Analytics</span>
              </Link>
              <Link
                to="/admin/rules"
                className={`px-3 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
                  isActive('/admin/rules') ? 'bg-[#0D0E12] text-white shadow-sm' : 'hover:text-black'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Rules Engine</span>
              </Link>
              <Link
                to="/admin/policies"
                className={`px-3 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
                  isActive('/admin/policies') ? 'bg-[#0D0E12] text-white shadow-sm' : 'hover:text-black'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Policy RAG</span>
              </Link>
              <Link
                to="/admin/audit-logs"
                className={`px-3 py-1.5 rounded-full transition-all flex items-center gap-1.5 ${
                  isActive('/admin/audit-logs') ? 'bg-[#0D0E12] text-white shadow-sm' : 'hover:text-black'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>Audit Trail</span>
              </Link>
            </>
          )}
        </nav>

        {/* Right CTA / User controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {user ? (
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-xs font-semibold text-neutral-800 leading-tight max-w-[130px] truncate">
                  {user.full_name}
                </span>
                <span className="text-[10px] tracking-wide font-medium text-[#FF5722] uppercase">
                  {user.role}
                </span>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleLogout}
                icon={LogOut}
                className="hidden sm:inline-flex !bg-[#0D0E12] !text-white hover:!bg-black text-xs px-2.5 py-1.5"
              >
                Sign out
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Link to="/login">
                <Button variant="ghost" size="sm" className="!text-neutral-800 hover:!text-black text-xs px-2.5 sm:px-3">
                  Log in
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="dark" size="sm" className="text-xs px-2.5 sm:px-3">
                  Sign Up
                </Button>
              </Link>
            </div>
          )}

          {/* Mobile hamburger button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-1.5 text-neutral-800 hover:bg-neutral-200 rounded-lg transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer (Responsive for phones & tablets) */}
      {mobileMenuOpen && (
        <div className="lg:hidden mt-3 pt-3 border-t border-neutral-300 flex flex-col gap-1.5 bg-[#FAF6EF] pb-2">
          {user && (
            <div className="px-3 py-2 bg-neutral-200/70 rounded-xl mb-1 flex items-center justify-between">
              <div className="flex flex-col">
                <span className="text-xs font-bold text-neutral-900">{user.full_name}</span>
                <span className="text-[10px] text-neutral-600 font-medium">{user.email}</span>
              </div>
              <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-md bg-[#FF5722] text-white">
                {user.role}
              </span>
            </div>
          )}

          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className={`px-3 py-2 text-xs font-semibold rounded-lg flex items-center justify-between ${
              isActive('/') ? 'bg-[#0D0E12] text-white' : 'text-neutral-800 hover:bg-neutral-200'
            }`}
          >
            <span>Overview</span>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
          </Link>

          {isStudent && (
            <>
              <Link
                to="/student/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className={`px-3 py-2 text-xs font-semibold rounded-lg flex items-center justify-between ${
                  isActive('/student/dashboard') ? 'bg-[#0D0E12] text-white' : 'text-neutral-800 hover:bg-neutral-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-[#FF5722]" />
                  <span>Verification Hub</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
              </Link>
              <Link
                to="/student/application"
                onClick={() => setMobileMenuOpen(false)}
                className={`px-3 py-2 text-xs font-semibold rounded-lg flex items-center justify-between ${
                  isActive('/student/application') ? 'bg-[#0D0E12] text-white' : 'text-neutral-800 hover:bg-neutral-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-neutral-600" />
                  <span>Application Form</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
              </Link>
              <Link
                to="/student/upload"
                onClick={() => setMobileMenuOpen(false)}
                className={`px-3 py-2 text-xs font-semibold rounded-lg flex items-center justify-between ${
                  isActive('/student/upload') ? 'bg-[#0D0E12] text-white' : 'text-neutral-800 hover:bg-neutral-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Upload className="w-4 h-4 text-neutral-600" />
                  <span>Upload Documents</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
              </Link>
              <Link
                to="/student/scholarship"
                onClick={() => setMobileMenuOpen(false)}
                className={`px-3 py-2 text-xs font-semibold rounded-lg flex items-center justify-between ${
                  isActive('/student/scholarship') ? 'bg-[#0D0E12] text-white' : 'text-neutral-800 hover:bg-neutral-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#FF5722]" />
                  <span>Scholarship Result</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
              </Link>
              <Link
                to="/student/simulator"
                onClick={() => setMobileMenuOpen(false)}
                className={`px-3 py-2 text-xs font-semibold rounded-lg flex items-center justify-between ${
                  isActive('/student/simulator') ? 'bg-[#0D0E12] text-white' : 'text-neutral-800 hover:bg-neutral-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-neutral-600" />
                  <span>What-If Simulator</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
              </Link>
              <Link
                to="/student/schemes"
                onClick={() => setMobileMenuOpen(false)}
                className={`px-3 py-2 text-xs font-semibold rounded-lg flex items-center justify-between ${
                  isActive('/student/schemes') ? 'bg-[#0D0E12] text-white' : 'text-neutral-800 hover:bg-neutral-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-600" />
                  <span>External Schemes</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
              </Link>
              <Link
                to="/student/chatbot"
                onClick={() => setMobileMenuOpen(false)}
                className={`px-3 py-2 text-xs font-semibold rounded-lg flex items-center justify-between ${
                  isActive('/student/chatbot') ? 'bg-[#0D0E12] text-white' : 'text-neutral-800 hover:bg-neutral-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-sky-600" />
                  <span>Policy AI Assistant</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
              </Link>
            </>
          )}

          {isOfficer && (
            <Link
              to="/officer/queue"
              onClick={() => setMobileMenuOpen(false)}
              className={`px-3 py-2 text-xs font-semibold rounded-lg flex items-center justify-between ${
                isActive('/officer/queue') ? 'bg-[#0D0E12] text-white' : 'text-neutral-800 hover:bg-neutral-200'
              }`}
            >
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-500" />
                <span>Officer Review Queue</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </Link>
          )}

          {isAdmin && (
            <>
              <Link
                to="/admin/analytics"
                onClick={() => setMobileMenuOpen(false)}
                className={`px-3 py-2 text-xs font-semibold rounded-lg flex items-center justify-between ${
                  isActive('/admin/analytics') ? 'bg-[#0D0E12] text-white' : 'text-neutral-800 hover:bg-neutral-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#FF5722]" />
                  <span>Analytics</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
              </Link>
              <Link
                to="/admin/rules"
                onClick={() => setMobileMenuOpen(false)}
                className={`px-3 py-2 text-xs font-semibold rounded-lg flex items-center justify-between ${
                  isActive('/admin/rules') ? 'bg-[#0D0E12] text-white' : 'text-neutral-800 hover:bg-neutral-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-neutral-600" />
                  <span>Rules Engine</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
              </Link>
              <Link
                to="/admin/policies"
                onClick={() => setMobileMenuOpen(false)}
                className={`px-3 py-2 text-xs font-semibold rounded-lg flex items-center justify-between ${
                  isActive('/admin/policies') ? 'bg-[#0D0E12] text-white' : 'text-neutral-800 hover:bg-neutral-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-neutral-600" />
                  <span>Policy RAG</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
              </Link>
              <Link
                to="/admin/audit-logs"
                onClick={() => setMobileMenuOpen(false)}
                className={`px-3 py-2 text-xs font-semibold rounded-lg flex items-center justify-between ${
                  isActive('/admin/audit-logs') ? 'bg-[#0D0E12] text-white' : 'text-neutral-800 hover:bg-neutral-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-neutral-600" />
                  <span>Audit Trail</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
              </Link>
            </>
          )}

          {user && (
            <button
              onClick={handleLogout}
              className="mt-2 w-full px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg flex items-center justify-center gap-2 border border-red-200 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      )}
    </header>
  );
};
