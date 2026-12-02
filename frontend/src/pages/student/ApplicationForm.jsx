import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  FileText,
  User,
  GraduationCap,
  Award,
  Shield,
  Save,
  ArrowRight,
  CheckCircle2
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { LoadingPanel } from '../../components/ui/Spinner';

export const ApplicationForm = () => {
  const toast = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    program: 'B.Tech Computer Science and Engineering',
    entrance_exam_name: 'LPUNEST',
    entrance_score: '',
    entrance_rank: '',
    class_10_percentage: '',
    class_12_percentage: '',
    sports_tier: 'NONE',
    defense_category: false,
    orphan_or_single_girl: false,
    // Profile fields
    dob: '',
    gender: 'MALE',
    category: 'GENERAL',
    family_income: '',
    state: '',
    city: '',
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [appRes, profRes] = await Promise.all([
          api.get('/applications/my-application/'),
          api.get('/applications/my-profile/'),
        ]);
        setFormData({
          ...formData,
          ...appRes.data,
          ...profRes.data,
        });
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await Promise.all([
        api.put('/applications/my-application/', {
          program: formData.program,
          entrance_exam_name: formData.entrance_exam_name,
          entrance_score: parseFloat(formData.entrance_score),
          entrance_rank: parseInt(formData.entrance_rank),
          class_10_percentage: parseFloat(formData.class_10_percentage),
          class_12_percentage: parseFloat(formData.class_12_percentage),
          sports_tier: formData.sports_tier,
          defense_category: Boolean(formData.defense_category),
          orphan_or_single_girl: Boolean(formData.orphan_or_single_girl),
        }),
        api.put('/applications/my-profile/', {
          dob: formData.dob,
          gender: formData.gender,
          category: formData.category,
          family_income: parseFloat(formData.family_income),
          state: formData.state,
          city: formData.city,
        }),
      ]);

      toast.success('Application Updated', 'Changes saved and scholarship re-evaluated deterministically.');
      navigate('/student/dashboard');
    } catch (err) {
      console.error(err);
      toast.error('Save Failed', 'Could not save application data.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-4 flex flex-col gap-8">
      <div>
        <span className="text-xs font-semibold text-[#FF5722] tracking-wider uppercase">Application Form</span>
        <h1 className="font-sans text-2xl sm:text-4xl font-bold tracking-tight text-neutral-100 mt-1">
          Admission & Scholarship Profile
        </h1>
        <p className="text-xs text-neutral-400 mt-1">
          Keep your academic and socio-economic details accurate. The deterministic rules engine uses these parameters.
        </p>
      </div>

      {loading ? (
        <LoadingPanel
          title="Loading Application & Profile Details..."
          subtitle="Fetching your academic records, entrance scores, and socio-economic parameters."
        />
      ) : (
      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        {/* Academic & Entrance Details */}
        <Card className="flex flex-col gap-5">
          <div className="flex items-center gap-2 pb-3 border-b border-white/10 text-sm font-semibold text-neutral-200">
            <GraduationCap className="w-4 h-4 text-[#FF5722]" />
            <span>Academic & Entrance Examination</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">Selected Degree Program</label>
              <input
                type="text"
                name="program"
                value={formData.program}
                onChange={handleChange}
                className="w-full bg-[#181A22] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-neutral-100 focus:outline-none focus:border-[#FF5722]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">Entrance Exam</label>
              <select
                name="entrance_exam_name"
                value={formData.entrance_exam_name}
                onChange={handleChange}
                className="w-full bg-[#181A22] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-neutral-100 focus:outline-none focus:border-[#FF5722]"
              >
                <option value="LPUNEST">LPUNEST (Lovely Professional University National Entrance)</option>
                <option value="JEE_MAIN">JEE Main</option>
                <option value="CUET">CUET</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">Entrance Score / Percentile (out of 100)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="100"
                name="entrance_score"
                value={formData.entrance_score}
                onChange={handleChange}
                className="w-full bg-[#181A22] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-neutral-100 focus:outline-none focus:border-[#FF5722]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">All India Rank</label>
              <input
                type="number"
                name="entrance_rank"
                value={formData.entrance_rank}
                onChange={handleChange}
                className="w-full bg-[#181A22] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-neutral-100 focus:outline-none focus:border-[#FF5722]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">Class 10th Aggregate (%)</label>
              <input
                type="number"
                step="0.1"
                min="40"
                max="100"
                name="class_10_percentage"
                value={formData.class_10_percentage}
                onChange={handleChange}
                className="w-full bg-[#181A22] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-neutral-100 focus:outline-none focus:border-[#FF5722]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">Class 12th Board Marks (%)</label>
              <input
                type="number"
                step="0.1"
                min="40"
                max="100"
                name="class_12_percentage"
                value={formData.class_12_percentage}
                onChange={handleChange}
                className="w-full bg-[#181A22] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-neutral-100 focus:outline-none focus:border-[#FF5722]"
              />
            </div>
          </div>
        </Card>

        {/* Socio-Economic & Achievements */}
        <Card className="flex flex-col gap-5">
          <div className="flex items-center gap-2 pb-3 border-b border-white/10 text-sm font-semibold text-neutral-200">
            <Award className="w-4 h-4 text-[#FF5722]" />
            <span>Socio-Economic & Special Category Factors</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">Social Category</label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="w-full bg-[#181A22] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-neutral-100 focus:outline-none focus:border-[#FF5722]"
              >
                <option value="GENERAL">General</option>
                <option value="OBC">OBC (Other Backward Classes)</option>
                <option value="SC">SC (Scheduled Caste)</option>
                <option value="ST">ST (Scheduled Tribe)</option>
                <option value="EWS">EWS (Economically Weaker Section)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">Annual Family Income (INR)</label>
              <input
                type="number"
                step="10000"
                name="family_income"
                value={formData.family_income}
                onChange={handleChange}
                className="w-full bg-[#181A22] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-neutral-100 focus:outline-none focus:border-[#FF5722]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">Sports / Cultural Representation</label>
              <select
                name="sports_tier"
                value={formData.sports_tier}
                onChange={handleChange}
                className="w-full bg-[#181A22] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-neutral-100 focus:outline-none focus:border-[#FF5722]"
              >
                <option value="NONE">None</option>
                <option value="DISTRICT">District Level Medalist (+5% waiver)</option>
                <option value="STATE">State Level Representation (+10% waiver)</option>
                <option value="NATIONAL">National Level Medalist (+15% waiver)</option>
                <option value="INTERNATIONAL">International Level Medalist (+25% waiver)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">Date of Birth</label>
              <input
                type="date"
                name="dob"
                value={formData.dob}
                onChange={handleChange}
                className="w-full bg-[#181A22] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-neutral-100 focus:outline-none focus:border-[#FF5722]"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row gap-4">
            <label className="flex items-center gap-2.5 cursor-pointer text-xs text-neutral-300">
              <input
                type="checkbox"
                name="defense_category"
                checked={formData.defense_category}
                onChange={handleChange}
                className="w-4 h-4 rounded border-neutral-700 bg-neutral-800 text-[#FF5722] focus:ring-[#FF5722]"
              />
              <span>Ward of Defense / Paramilitary Personnel (+5% waiver)</span>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer text-xs text-neutral-300">
              <input
                type="checkbox"
                name="orphan_or_single_girl"
                checked={formData.orphan_or_single_girl}
                onChange={handleChange}
                className="w-4 h-4 rounded border-neutral-700 bg-neutral-800 text-[#FF5722] focus:ring-[#FF5722]"
              />
              <span>Single Girl Child / Orphan Empowerment (+5% waiver)</span>
            </label>
          </div>
        </Card>

        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => navigate('/student/dashboard')}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={saving}
            icon={Save}
            className="w-full sm:w-auto"
          >
            {saving ? 'Saving & Recalculating...' : 'Save & Recalculate Scholarship'}
          </Button>
        </div>
      </form>
      )}
    </div>
  );
};
