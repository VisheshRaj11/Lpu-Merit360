import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  User,
  Mail,
  Lock,
  Phone,
  ArrowRight,
  ShieldCheck,
  GraduationCap,
  FileCheck2,
  Sliders
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export const Register = () => {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
    role: 'STUDENT',
  });
  const [loading, setLoading] = useState(false);

  const roles = [
    {
      id: 'STUDENT',
      label: 'Student',
      sublabel: 'Admission & Scholarship',
      icon: GraduationCap,
    },
    {
      id: 'OFFICER',
      label: 'Official',
      sublabel: 'Document Verification',
      icon: FileCheck2,
    },
    {
      id: 'ADMIN',
      label: 'Admin',
      sublabel: 'Rules & Management',
      icon: Sliders,
    },
  ];

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRoleSelect = (roleId) => {
    setFormData({ ...formData, role: roleId });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirm_password) {
      toast.error('Password Mismatch', 'The passwords you entered do not match');
      return;
    }

    setLoading(true);
    try {
      const user = await register({
        full_name: formData.full_name,
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
        role: formData.role,
      });

      toast.success(
        'Registration Complete',
        `Welcome to LPU Merit360, ${user.full_name} (${user.role})`
      );

      // Route based on role
      if (user.role === 'OFFICER') {
        navigate('/officer/queue');
      } else if (user.role === 'ADMIN') {
        navigate('/admin/analytics');
      } else {
        navigate('/student/dashboard');
      }
    } catch (err) {
      console.error(err);
      toast.error(
        'Registration Failed',
        err.response?.data?.detail || 'An error occurred during registration'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto py-6 sm:py-12 px-2 sm:px-4">
      <div className="text-center mb-6 sm:mb-8">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#FF5722]/15 text-[#FF5722] mb-3">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h2 className="font-sans text-2xl sm:text-3xl font-bold tracking-tight text-neutral-100">
          Create an Account
        </h2>
        <p className="text-xs text-neutral-400 mt-1">
          Select your portal role and start with LPU Merit360
        </p>
      </div>

      <Card className="flex flex-col gap-5 border border-white/10 p-4 sm:p-7">
        {/* Role Selector Tabs */}
        <div>
          <label className="block text-xs font-medium text-neutral-300 mb-2">
            Select Your Role
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {roles.map((r) => {
              const Icon = r.icon;
              const isSelected = formData.role === r.id;
              return (
                <button
                  type="button"
                  key={r.id}
                  onClick={() => handleRoleSelect(r.id)}
                  className={`flex flex-col items-start sm:items-center text-left sm:text-center p-3 rounded-xl border transition-all ${
                    isSelected
                      ? 'bg-[#FF5722]/15 border-[#FF5722] text-white shadow-sm ring-1 ring-[#FF5722]'
                      : 'bg-[#181A22] border-white/10 text-neutral-400 hover:border-white/25 hover:text-neutral-200'
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center mb-1.5 ${
                      isSelected
                        ? 'bg-[#FF5722] text-white'
                        : 'bg-white/5 text-neutral-400'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-semibold block text-neutral-100">
                    {r.label}
                  </span>
                  <span className="text-[10px] text-neutral-400 leading-tight">
                    {r.sublabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3" />
              <input
                type="text"
                name="full_name"
                required
                value={formData.full_name}
                onChange={handleChange}
                placeholder={
                  formData.role === 'STUDENT'
                    ? 'Aarav Sharma'
                    : formData.role === 'OFFICER'
                    ? 'Dr. Ramanpreet Singh'
                    : 'System Administrator'
                }
                className="w-full bg-[#181A22] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-[#FF5722] transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3" />
              <input
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder={
                  formData.role === 'STUDENT'
                    ? 'student@lpu.in'
                    : formData.role === 'OFFICER'
                    ? 'officer.verification@lpu.in'
                    : 'admin@lpu.in'
                }
                className="w-full bg-[#181A22] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-[#FF5722] transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">
              Phone Number
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3" />
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+91 98765 43210"
                className="w-full bg-[#181A22] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-[#FF5722] transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  name="password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="w-full bg-[#181A22] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-[#FF5722] transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  name="confirm_password"
                  required
                  value={formData.confirm_password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="w-full bg-[#181A22] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-[#FF5722] transition-colors"
                />
              </div>
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="md"
            loading={loading}
            className="w-full mt-2 py-3 text-sm font-semibold"
            icon={ArrowRight}
            iconPosition="right"
          >
            {formData.role === 'STUDENT'
              ? 'Create Student Account'
              : formData.role === 'OFFICER'
              ? 'Create Official / Officer Account'
              : 'Create Administrator Account'}
          </Button>
        </form>

        <div className="text-center text-xs text-neutral-400 pt-3 border-t border-white/10">
          Already registered?{' '}
          <Link
            to="/login"
            className="text-[#FF5722] hover:underline font-medium"
          >
            Sign in to existing account
          </Link>
        </div>
      </Card>
    </div>
  );
};
