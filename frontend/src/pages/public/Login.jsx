import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Lock, Mail, ArrowRight, ShieldCheck, UserCheck, ShieldAlert, Sparkles } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export const Login = () => {
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get('role');
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (roleParam === 'officer') {
      setEmail('officer@lpu.in');
      setPassword('OfficerPass123');
    } else if (roleParam === 'admin') {
      setEmail('admin@lpu.in');
      setPassword('AdminPass123');
    } else if (roleParam === 'student') {
      setEmail('student@lpu.in');
      setPassword('StudentPass123');
    }
  }, [roleParam]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      toast.warning('Input Required', 'Please enter your email and password');
      return;
    }

    setLoading(true);
    try {
      const user = await login(email, password);
      toast.success('Welcome Back', `Logged in successfully as ${user.full_name}`);

      if (user.role === 'OFFICER') {
        navigate('/officer/queue');
      } else if (user.role === 'ADMIN') {
        navigate('/admin/analytics');
      } else {
        navigate('/student/dashboard');
      }
    } catch (err) {
      console.error(err);
      toast.error('Authentication Failed', err.response?.data?.detail || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const handleFillDemo = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    toast.info('Demo Filled', `Selected credentials for ${demoEmail}`);
  };

  return (
    <div className="max-w-md mx-auto py-10 sm:py-16">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#FF5722]/15 text-[#FF5722] mb-3">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="font-sans text-2xl sm:text-3xl font-bold tracking-tight text-neutral-100">Sign in to Merit360</h2>
        <p className="text-xs text-neutral-400 mt-1">Access admission verification and scholarship intelligence</p>
      </div>

      <Card className="flex flex-col gap-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@lpu.in"
                className="w-full bg-[#181A22] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-[#FF5722] focus:ring-1 focus:ring-[#FF5722] transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#181A22] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-[#FF5722] focus:ring-1 focus:ring-[#FF5722] transition-colors"
              />
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="md"
            loading={loading}
            className="w-full mt-2"
            icon={ArrowRight}
            iconPosition="right"
          >
            Sign In
          </Button>
        </form>

        {/* Demo Accounts Quick-Select */}
        <div className="pt-4 border-t border-white/10 flex flex-col gap-2.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 text-center">
            One-Click Demo Credentials
          </span>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleFillDemo('student@lpu.in', 'StudentPass123')}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-medium text-neutral-300 flex flex-col items-center gap-1 transition-colors"
            >
              <UserCheck className="w-4 h-4 text-emerald-400" />
              <span>Student</span>
            </button>

            <button
              type="button"
              onClick={() => handleFillDemo('officer@lpu.in', 'OfficerPass123')}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-medium text-neutral-300 flex flex-col items-center gap-1 transition-colors"
            >
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <span>Officer</span>
            </button>

            <button
              type="button"
              onClick={() => handleFillDemo('admin@lpu.in', 'AdminPass123')}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-medium text-neutral-300 flex flex-col items-center gap-1 transition-colors"
            >
              <Sparkles className="w-4 h-4 text-[#FF5722]" />
              <span>Admin</span>
            </button>
          </div>
        </div>

        <div className="text-center text-xs text-neutral-400">
          Don't have an account?{' '}
          <Link to="/register" className="text-[#FF5722] hover:underline font-medium">
            Register here
          </Link>
        </div>
      </Card>
    </div>
  );
};
