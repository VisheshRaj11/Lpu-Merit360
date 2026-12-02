import React, { useState, useEffect } from 'react';
import { api } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  Upload,
  RefreshCw,
  FileText
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Spinner } from '../../components/ui/Spinner';

export const PolicyManager = () => {
  const toast = useToast();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('SCHOLARSHIP');
  const [content, setContent] = useState('');
  const [policyFile, setPolicyFile] = useState(null);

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
    if (!policyFile && (!title.trim() || !content.trim())) {
      toast.warning('Input Required', 'Provide a title & policy text, or upload a .pdf / .txt policy file.');
      return;
    }

    setSubmitting(true);
    try {
      let res;
      if (policyFile) {
        const fd = new FormData();
        fd.append('file', policyFile);
        fd.append('category', category);
        if (title.trim()) fd.append('title', title.trim());
        res = await api.post('/policies/documents/', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        res = await api.post('/policies/documents/', {
          title: title.trim(),
          category: category,
          content: content.trim(),
        });
      }

      toast.success('Document Indexed', res.data.message);
      setTitle('');
      setContent('');
      setPolicyFile(null);
      fetchPolicies();
    } catch (err) {
      console.error(err);
      toast.error('Indexing Failed', err.response?.data?.detail || 'Could not index policy document.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-2 flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#FF5722] tracking-wider uppercase">RAG Knowledge Base</span>
            <span className="text-neutral-500">·</span>
            <Badge variant="verified" size="sm">Vector Indexed</Badge>
          </div>
          <h1 className="font-sans text-2xl sm:text-3xl font-bold tracking-tight text-neutral-100 mt-1">
            Official Policy Document Manager
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Upload or paste official guidelines. Documents are chunked and embedded for the multilingual student Policy AI.
          </p>
        </div>

        <Button variant="secondary" size="sm" loading={loading} onClick={fetchPolicies} icon={RefreshCw} className="text-xs">
          Refresh List
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Ingestion Form */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <Card className="flex flex-col gap-4">
            <h3 className="text-sm font-semibold text-neutral-200 uppercase tracking-wider">
              Index New Policy Document
            </h3>

            <form onSubmit={handleUpload} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1.5">Document Title</label>
                <input
                  type="text"
                  required={!policyFile}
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
                  Upload Policy File (.PDF, .TXT, .MD) — Optional
                </label>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[#181A22] border border-dashed border-white/15">
                  <FileText className="w-4 h-4 text-[#FF5722] shrink-0" />
                  <input
                    type="file"
                    accept=".pdf,.txt,.md"
                    onChange={(e) => setPolicyFile(e.target.files?.[0] || null)}
                    className="text-xs text-neutral-300 file:mr-3 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-[#FF5722]/20 file:text-[#FF5722] hover:file:bg-[#FF5722]/30 cursor-pointer w-full"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                  Or Paste Policy Text Content (Divided into Clauses / Paragraphs)
                </label>
                <textarea
                  rows={6}
                  required={!policyFile}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Clause 1.1: General Eligibility... Separate distinct clauses with blank lines for semantic chunking."
                  className="w-full bg-[#181A22] border border-white/10 rounded-xl p-3 text-xs text-neutral-100 font-sans focus:outline-none focus:border-[#FF5722] section-scroll"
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
                {submitting ? 'Generating Embeddings & Indexing...' : 'Chunk & Index into Vector Store'}
              </Button>
            </form>
          </Card>
        </div>

        {/* Right: Scrollable Indexed Policy List */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <Card className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-neutral-200 uppercase tracking-wider border-b border-white/10 pb-2">
              Indexed Documents ({documents.length})
            </h3>

            {loading ? (
              <div className="py-10 flex justify-center">
                <Spinner size="sm" label="Loading policy index..." />
              </div>
            ) : documents.length === 0 ? (
              <p className="text-xs text-neutral-400 py-4">No policy documents indexed yet.</p>
            ) : (
              <div className="space-y-3 max-h-[460px] section-scroll pr-1.5">
                {documents.map((doc) => (
                  <div key={doc.id} className="p-3.5 bg-white/5 rounded-xl border border-white/10 flex flex-col gap-1.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-neutral-100">{doc.title}</span>
                      <Badge variant="verified" size="sm">{doc.chunks_count} Chunks</Badge>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-neutral-400">
                      <span>Category: {doc.category}</span>
                      <span>·</span>
                      <span>{doc.has_embeddings ? 'Vector Embedded' : 'Keyword Indexed'}</span>
                    </div>
                    {doc.content_preview && (
                      <p className="text-[11px] text-neutral-400 line-clamp-2 mt-0.5">{doc.content_preview}</p>
                    )}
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
