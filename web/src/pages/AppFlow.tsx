import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import * as api from '../api';

export default function AppFlow() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [resumeText, setResumeText] = useState('');
  const [jd, setJd] = useState('');
  const [uploading, setUploading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [subscription, setSubscription] = useState<{
    plan_type: string;
    reports_used: number;
    reports_limit: number;
  } | null>(null);

  const loadSubscription = () => {
    api.getSubscription().then(setSubscription);
  };

  useEffect(() => {
    loadSubscription();
  }, []);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('Only PDF files are accepted (max 3MB).');
      return;
    }
    setError('');
    setUploading(true);
    try {
      const { resume_text } = await api.uploadResume(file);
      setResumeText(resume_text);
      loadSubscription();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resumeText.trim()) {
      setError('Upload a resume or paste resume text first.');
      return;
    }
    if (!jd.trim()) {
      setError('Paste the job description.');
      return;
    }
    setError('');
    setGenerating(true);
    try {
      const report = await api.generateReport(jd, resumeText);
      navigate(`/report/${report.id}`, { state: { report } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Report generation failed');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="font-display font-bold text-xl text-slate-900">ResumeMatcher</h1>
          <div className="flex items-center gap-4">
            {subscription && (
              <span className="text-sm text-slate-600">
                Reports: {subscription.reports_used} / {subscription.reports_limit}
              </span>
            )}
            <span className="text-sm text-slate-500">{user?.email}</span>
            <button
              onClick={logout}
              className="text-sm text-slate-500 hover:text-slate-700"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-10">
        <div className="mb-8">
          <h2 className="font-display font-semibold text-2xl text-slate-900">
            Optimize your resume for a job
          </h2>
          <p className="text-slate-600 mt-1">
            Upload your resume, paste the job description, and get a tailored report.
          </p>
        </div>

        <form onSubmit={handleGenerate} className="space-y-8">
          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="font-semibold text-slate-800 mb-3">1. Resume</h3>
            <div className="flex flex-col sm:flex-row gap-4">
              <label className="flex-1 cursor-pointer">
                <span className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-sm font-medium text-slate-700 transition">
                  {uploading ? 'Uploading…' : 'Upload PDF (max 3MB)'}
                </span>
                <input
                  type="file"
                  accept=".pdf"
                  className="hidden"
                  onChange={handleFile}
                  disabled={uploading}
                />
              </label>
              <span className="text-slate-400 text-sm self-center">or paste text below</span>
            </div>
            <textarea
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste or edit resume text here…"
              rows={8}
              className="mt-3 w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 outline-none transition resize-y text-sm"
            />
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="font-semibold text-slate-800 mb-3">2. Job description</h3>
            <textarea
              value={jd}
              onChange={(e) => setJd(e.target.value)}
              placeholder="Paste the full job description here (max 6,000 characters)…"
              rows={10}
              maxLength={6000}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 outline-none transition resize-y text-sm"
            />
            <p className="text-slate-400 text-xs mt-1">{jd.length} / 6000</p>
          </section>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={generating || !resumeText.trim() || !jd.trim()}
            className="w-full py-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold shadow-lg shadow-teal-500/25 transition disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {generating ? 'Generating report…' : 'Generate optimization report'}
          </button>
        </form>

        <div className="mt-8 flex flex-wrap gap-4 justify-center text-sm">
          <Link to="/pricing" className="text-teal-600 hover:underline">Plans & pricing</Link>
          <span className="text-slate-300">·</span>
          <span className="text-slate-500">Free: 1 report. Paid: ₹399/mo for 10 reports.</span>
        </div>
      </main>
    </div>
  );
}
