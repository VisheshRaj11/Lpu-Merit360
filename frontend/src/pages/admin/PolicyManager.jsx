import React, { useState, useEffect } from 'react';
import { api } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  BookOpen,
  Upload,
  FileText,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  Plus
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';

export const PolicyManager = () => {
  const toast = useToast();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('SCHOLARSHIP');
  const [content, setContent] = useState('');

  const fetchPolicies = async () => {
    setLoading(true);
    try {
      const res = await api.get('/policies/documents/');
      setDocuments(res.data);
    } catch (err) {
      console.error(err);
      toast.error('Sync Error', 'Failed to load policy documents.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPolicies();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      toast.warning('Input Required', 'Please provide both title and policy content text.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/policies/documents/', {
        title: title.trim(),
        category: category,
        content: content.trim(),
      });

      toast.success('Document Indexed', res.data.message);
      setTitle('');
      setContent('');
      fetchPolicies();
    } catch (err) {
      console.error(err);
      toast.error('Indexing Failed', 'Could not index policy document.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-4 flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#FF5722] tracking-wider uppercase">RAG Knowledge Base</span>
            <span className="text-neutral-500">·</span>
            <Badge variant="verified" size="sm">Policy Ingestion</Badge>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-neutral-100 mt-1">
            Official Policy Document Manager
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Index official guidelines into chunked vector embeddings for the multilingual student policy chatbot.
          </p>
        </div>

        <Button variant="secondary" size="sm" onClick={fetchPolicies} icon={RefreshCw} className="text-xs">
          Refresh List
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Ingestion Form */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <Card className="flex flex-col gap-4">
            <h3 className="text-sm font-semibold text-neutral-200 uppercase tracking-wider">
              Index New Policy Document
            </h3>

            <form onSubmit={handleUpload} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1.5">Document Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. LPU Sports & Extracurricular Guidelines 2026"
                  className="w-full bg-[#181A22] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-neutral-100 focus:outline-none focus:border-[#FF5722]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1.5">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-[#181A22] border border-white/10 rounded-xl px-4 py-2 text-xs text-neutral-100 focus:outline-none focus:border-[#FF5722]"
                >
                  <option value="SCHOLARSHIP">Scholarship Policy</option>
                  <option value="ADMISSION">Admission Guidelines</option>
                  <option value="EXAM_POLICY">Examination & Grading Policy</option>
                  <option value="SPORTS_POLICY">Sports & Cultural Quotas</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                  Policy Text Content (Divided into paragraphs or numbered clauses)
                </label>
                <textarea
                  rows={8}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Clause 1.1: General Eligibility... Separate distinct clauses with double line breaks for automated paragraph chunking."
                  className="w-full bg-[#181A22] border border-white/10 rounded-xl p-3 text-xs text-neutral-100 font-sans focus:outline-none focus:border-[#FF5722]"
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={submitting}
                icon={Upload}
                className="w-full text-xs"
              >
                Chunk & Index into Vector Store
              </Button>
            </form>
          </Card>
        </div>

        {/* Right: Existing Documents */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Card className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-neutral-200 uppercase tracking-wider border-b border-white/10 pb-2">
              Indexed Documents ({documents.length})
            </h3>

            {loading ? (
              <p className="text-xs text-neutral-400">Loading documents...</p>
            ) : documents.length === 0 ? (
              <p className="text-xs text-neutral-400">No policy documents indexed yet.</p>
            ) : (
              <div className="space-y-3">
                {documents.map((doc) => (
                  <div key={doc.id} className="p-3 bg-white/5 rounded-xl border border-white/5 flex flex-col gap-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-neutral-200">{doc.title}</span>
                      <Badge variant="verified" size="sm">{doc.chunks_count} Chunks</Badge>
                    </div>
                    <span className="text-neutral-400">Category: {doc.category}</span>
                    <span className="text-[10px] text-neutral-500">Version: {doc.version}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
