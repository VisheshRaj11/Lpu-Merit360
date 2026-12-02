import React, { useState, useEffect } from 'react';
import { api } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  FileText,
  Clock,
  Shield,
  Filter,
  RefreshCw,
  Search,
  CheckCircle2
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { LoadingPanel } from '../../components/ui/Spinner';

export const AuditLogViewer = () => {
  const toast = useToast();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('');

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/analytics/audit-logs/', {
        params: { role: roleFilter || undefined }
      });
      setLogs(res.data);
    } catch (err) {
      console.error(err);
      toast.error('Sync Error', 'Failed to load audit logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [roleFilter]);

  return (
    <div className="max-w-6xl mx-auto py-4 flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#FF5722] tracking-wider uppercase">Compliance & Auditing</span>
            <span className="text-neutral-500">·</span>
            <Badge variant="verified" size="sm">Immutable Ledger</Badge>
          </div>
          <h1 className="font-sans text-2xl sm:text-4xl font-bold tracking-tight text-neutral-100 mt-1">
            System Decision & Activity Audit Trail
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Every verification routing, officer remark, rule update, and login is immutably logged with actor identity.
          </p>
        </div>

        <Button variant="secondary" size="sm" onClick={fetchLogs} icon={RefreshCw} className="text-xs">
          Refresh Ledger
        </Button>
      </div>

      {/* Role Filters */}
      <div className="flex items-center gap-2 p-2 rounded-2xl bg-[#14161E] border border-white/10">
        <span className="text-xs font-semibold text-neutral-400 uppercase px-2">Actor Role:</span>
        {['', 'STUDENT', 'OFFICER', 'ADMIN', 'SYSTEM'].map((r) => (
          <button
            key={r}
            onClick={() => setRoleFilter(r)}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
              roleFilter === r
                ? 'bg-[#FF5722] text-white shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            {r || 'ALL ROLES'}
          </button>
        ))}
      </div>

      {/* Audit Log Table */}
      {loading ? (
        <LoadingPanel
          title="Loading Immutable Audit Trail..."
          subtitle="Querying verification, officer, and rule engine events."
        />
      ) : (
      <Card className="flex flex-col gap-4 p-0 overflow-hidden">
        <div className="overflow-auto max-h-[520px] section-scroll">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#14161E] border-b border-white/10 text-neutral-400 uppercase text-[10px] sticky top-0 z-10">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Target Type</th>
                <th className="py-3 px-4">Audit Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-white/5 transition-colors">
                  <td className="py-3 px-4 text-neutral-400 whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 font-semibold text-neutral-200">
                    {log.actor_name || log.actor_id}
                  </td>
                  <td className="py-3 px-4">
                    <Badge
                      variant={
                        log.actor_role === 'ADMIN'
                          ? 'ai'
                          : log.actor_role === 'OFFICER'
                          ? 'review'
                          : log.actor_role === 'SYSTEM'
                          ? 'verified'
                          : 'neutral'
                      }
                      size="sm"
                    >
                      {log.actor_role}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 font-mono font-medium text-neutral-300">
                    {log.action}
                  </td>
                  <td className="py-3 px-4 text-neutral-400 font-mono">
                    {log.target_type}
                  </td>
                  <td className="py-3 px-4 text-neutral-400 max-w-xs truncate font-mono text-[11px]">
                    {JSON.stringify(log.details)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      )}
    </div>
  );
};
