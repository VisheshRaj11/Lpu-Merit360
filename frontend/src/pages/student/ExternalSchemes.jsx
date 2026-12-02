import React, { useState, useEffect } from 'react';
import { api } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  Sparkles,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  FileCheck2,
  Calendar,
  Building2,
  ArrowRight
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { LoadingPanel } from '../../components/ui/Spinner';

export const ExternalSchemes = () => {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [schemes, setSchemes] = useState([]);

  useEffect(() => {
    const fetchSchemes = async () => {
      try {
        const res = await api.get('/scholarships/external-schemes/');
        setSchemes(res.data);
      } catch (err) {
        console.error(err);
        toast.error('Sync Error', 'Could not load external scholarship schemes.');
      } finally {
        setLoading(false);
      }
    };
    fetchSchemes();
  }, []);

  return (
    <div className="max-w-5xl mx-auto py-4 flex flex-col gap-8">
      <div>
        <span className="text-xs font-semibold text-[#FF5722] tracking-wider uppercase">External Financial Aid</span>
        <h1 className="font-sans text-2xl sm:text-4xl font-bold tracking-tight text-neutral-100 mt-1">
          Government & Corporate Scholarship Schemes
        </h1>
        <p className="text-xs text-neutral-400 mt-1">
          Ranked recommendations matched against your profile marks, category, and family income.
        </p>
      </div>

      {loading ? (
        <LoadingPanel
          title="Matching External Scholarship Schemes..."
          subtitle="Ranking government and private grants against your verified profile."
        />
      ) : (
        <div className="flex flex-col gap-4 max-h-[600px] section-scroll pr-1.5">
          {schemes.map((scheme) => (
            <Card key={scheme.scheme_id} hover className="flex flex-col sm:flex-row justify-between gap-6">
              <div className="flex flex-col gap-2.5 max-w-2xl">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant={scheme.is_eligible ? 'verified' : 'neutral'} size="sm">
                    {scheme.is_eligible ? 'Profile Matches' : 'Criteria Pending'}
                  </Badge>
                  <span className="text-xs font-semibold text-neutral-400">{scheme.provider}</span>
                </div>

                <h3 className="text-lg font-bold text-neutral-100">{scheme.name}</h3>
                <p className="text-xs text-neutral-300 leading-relaxed">{scheme.description}</p>

                <div className="p-3 bg-white/5 rounded-xl border border-white/5 flex items-center justify-between text-xs mt-1">
                  <div>
                    <span className="text-neutral-400 block text-[11px] uppercase">Financial Benefit</span>
                    <span className="font-semibold text-emerald-400">{scheme.benefit_description}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-neutral-400 block text-[11px] uppercase">Application Deadline</span>
                    <span className="text-neutral-200">{scheme.deadline}</span>
                  </div>
                </div>

                {/* Eligibility notes */}
                <div className="text-xs text-neutral-400 space-y-1">
                  <span className="font-semibold text-neutral-300">Eligibility Evaluation:</span>
                  {scheme.eligibility_notes?.map((note, idx) => (
                    <div key={idx} className="flex items-center gap-1.5 text-[11px]">
                      {scheme.is_eligible ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      )}
                      <span>{note}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right CTA */}
              <div className="flex flex-col justify-between items-end shrink-0 gap-4">
                <a
                  href={scheme.apply_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto"
                >
                  <Button
                    variant={scheme.is_eligible ? 'primary' : 'secondary'}
                    size="sm"
                    icon={ExternalLink}
                    iconPosition="right"
                    className="w-full text-xs"
                  >
                    Apply on Portal
                  </Button>
                </a>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
