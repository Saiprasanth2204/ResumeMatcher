import { Link, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

export default function Landing() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user) navigate('/app', { replace: true });
  }, [loading, user, navigate]);

  if (loading || user) return null;
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-50 via-teal-50/20 to-amber-50/10">
      <nav className="flex items-center justify-between max-w-5xl mx-auto w-full px-4 py-6">
        <Link to="/" className="font-display font-bold text-xl text-slate-900">ResumeMatcher</Link>
        <div className="flex items-center gap-4">
          <Link to="/pricing" className="text-slate-600 hover:text-slate-900 text-sm font-medium">
            Pricing
          </Link>
          <Link
            to="/login"
            className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold transition"
          >
            Sign in
          </Link>
        </div>
      </nav>
      <main className="flex-1 flex flex-col items-center justify-center px-4 text-center max-w-2xl mx-auto">
        <h1 className="font-display font-bold text-4xl sm:text-5xl text-slate-900 tracking-tight">
          Job-specific resume alignment for Indian IT
        </h1>
        <p className="mt-5 text-slate-600 text-lg">
          Upload your resume, paste the job description, get a clear match score and tailored improvements. Fast, affordable, no fluff.
        </p>
        <div className="mt-10 flex flex-wrap gap-4 justify-center">
          <Link
            to="/login"
            className="px-6 py-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold shadow-lg shadow-teal-500/25 transition"
          >
            Get started
          </Link>
        </div>
        <ul className="mt-16 flex flex-wrap justify-center gap-x-10 gap-y-2 text-sm text-slate-500">
          <li>PDF resume · max 3MB</li>
          <li>Paste JD · 6000 chars</li>
          <li>One report flow</li>
        </ul>
      </main>
    </div>
  );
}
