import { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import * as api from '../api';

type ReportData = {
  match_score: number;
  explanation?: string;
  missing_critical_skills?: string[];
  partial_match_skills?: string[];
  high_priority_skills?: string[];
  improved_bullets?: Array<{ original: string; improved: string; reason_for_change: string }>;
  tailored_summary?: string;
};

export default function ReportPage() {
  const { reportId } = useParams<{ reportId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [report, setReport] = useState<{
    id: number;
    match_score: number;
    report_data: ReportData | null;
    created_at?: string;
  } | null>(location.state?.report ?? null);
  const [loading, setLoading] = useState(!report);

  useEffect(() => {
    if (report) return;
    const id = reportId ? parseInt(reportId, 10) : NaN;
    if (!Number.isFinite(id)) {
      navigate('/app');
      return;
    }
    api.getReport(id).then((r) => {
      setReport(r);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [reportId, report, navigate]);

  if (loading || !report) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-slate-500">Loading report…</div>
      </div>
    );
  }

  const data = report.report_data || {};
  const score = report.match_score ?? data.match_score ?? 0;
  const scoreColor =
    score >= 70 ? 'text-emerald-600' : score >= 50 ? 'text-amber-600' : 'text-rose-600';

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <button
            onClick={() => navigate('/app')}
            className="text-sm text-slate-600 hover:text-slate-900 font-medium"
          >
            ← Back to dashboard
          </button>
          <h1 className="font-display font-bold text-xl text-slate-900">ResumeMatcher</h1>
          <div className="w-24" />
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-10">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Section 1 – Match score */}
          <section className="p-8 border-b border-slate-100">
            <h2 className="font-display font-semibold text-lg text-slate-800 mb-4">
              Match score
            </h2>
            <div className="flex flex-col sm:flex-row sm:items-center gap-6">
              <div className={`text-5xl font-bold ${scoreColor}`}>{Math.round(score)}</div>
              <div className="flex-1">
                <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-teal-500 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
                  />
                </div>
                <p className="text-slate-600 text-sm mt-3 leading-relaxed">
                  {data.explanation || 'No explanation generated.'}
                </p>
              </div>
            </div>
          </section>

          {/* Section 2 – Missing critical skills */}
          {(data.missing_critical_skills?.length || data.high_priority_skills?.length) ? (
            <section className="p-8 border-b border-slate-100">
              <h2 className="font-display font-semibold text-lg text-slate-800 mb-3">
                Missing critical skills
              </h2>
              <ul className="flex flex-wrap gap-2">
                {(data.missing_critical_skills || data.high_priority_skills || []).map((s) => (
                  <li
                    key={s}
                    className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-800 text-sm font-medium"
                  >
                    {s}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {/* Section 3 – Partial matches */}
          {data.partial_match_skills?.length ? (
            <section className="p-8 border-b border-slate-100">
              <h2 className="font-display font-semibold text-lg text-slate-800 mb-3">
                Partial matches
              </h2>
              <p className="text-slate-600 text-sm mb-2">
                Skills present but could be strengthened in your resume.
              </p>
              <ul className="flex flex-wrap gap-2">
                {data.partial_match_skills.map((s) => (
                  <li
                    key={s}
                    className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800 text-sm"
                  >
                    {s}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {/* Section 4 – Improved bullets */}
          {data.improved_bullets?.length ? (
            <section className="p-8 border-b border-slate-100">
              <h2 className="font-display font-semibold text-lg text-slate-800 mb-4">
                Improved bullet suggestions
              </h2>
              <ul className="space-y-4">
                {data.improved_bullets.map((b, i) => (
                  <li key={i} className="pl-4 border-l-2 border-teal-200 space-y-2">
                    <p className="text-slate-500 text-sm line-through">{b.original}</p>
                    <p className="text-slate-800 font-medium">{b.improved}</p>
                    <p className="text-slate-600 text-sm">{b.reason_for_change}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {/* Section 5 – Summary */}
          {data.tailored_summary ? (
            <section className="p-8">
              <h2 className="font-display font-semibold text-lg text-slate-800 mb-3">
                Tailored professional summary
              </h2>
              <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                {data.tailored_summary}
              </p>
            </section>
          ) : null}
        </div>

        <div className="mt-8 text-center">
          <button
            onClick={() => navigate('/app')}
            className="px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold"
          >
            Create another report
          </button>
        </div>
      </main>
    </div>
  );
}
