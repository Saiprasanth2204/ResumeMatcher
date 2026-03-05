import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import * as api from '../api';

declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

interface RazorpayOptions {
  key: string;
  order_id: string;
  amount?: number;
  currency: string;
  name: string;
  description: string;
  handler: (response: { razorpay_payment_id: string; razorpay_order_id: string }) => void;
  prefill?: { email?: string };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, handler: () => void) => void;
}

const plans = [
  {
    name: 'Free',
    planId: null as null,
    price: '₹0',
    period: 'lifetime',
    reports: '1 report',
    description: 'Try ResumeMatcher with one full optimization report. No card required.',
    cta: 'Get started',
    primary: false,
    isFree: true,
  },
  {
    name: 'Single report',
    planId: 'single_report' as const,
    price: '₹199',
    period: 'one-time',
    reports: '1 report',
    description: 'Need one optimization report? Pay once, no subscription.',
    cta: 'Buy once',
    primary: false,
    isFree: false,
  },
  {
    name: 'Pro',
    planId: 'monthly' as const,
    price: '₹399',
    period: 'per month',
    reports: '10 reports / month',
    description: 'Best for active job seekers. Generate up to 10 reports every month.',
    cta: 'Subscribe',
    primary: true,
    isFree: false,
  },
];

export default function Pricing() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (window.Razorpay) return;
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);
  }, []);

  const openRazorpay = async (planId: 'monthly' | 'single_report') => {
    if (!user) {
      navigate('/login?next=/pricing');
      return;
    }
    setError('');
    setLoadingPlan(planId);
    try {
      const { order_id, key_id, amount, currency } = await api.createPayment(planId);
      const description =
        planId === 'monthly' ? 'Pro – 10 reports per month' : 'Single optimization report';
      const options: RazorpayOptions = {
        key: key_id,
        order_id,
        currency,
        name: 'ResumeMatcher',
        description,
        amount: amount * 100,
        prefill: { email: user.email },
        handler() {
          setLoadingPlan(null);
          navigate('/app');
        },
      };
      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', () => {
        setLoadingPlan(null);
        setError('Payment failed. Please try again.');
      });
      rzp.open();
    } catch (err) {
      setLoadingPlan(null);
      setError(err instanceof Error ? err.message : 'Could not start payment');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-teal-50/20 to-amber-50/10">
      <nav className="flex items-center justify-between max-w-5xl mx-auto w-full px-4 py-6">
        <Link to="/" className="font-display font-bold text-xl text-slate-900">
          ResumeMatcher
        </Link>
        <div className="flex items-center gap-4">
          <Link to="/pricing" className="text-slate-600 hover:text-slate-900 text-sm font-medium">
            Pricing
          </Link>
          {!user && (
            <Link
              to="/login"
              className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold transition"
            >
              Sign in
            </Link>
          )}
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-slate-900 tracking-tight">
            Plans & pricing
          </h1>
          <p className="mt-3 text-slate-600 max-w-xl mx-auto">
            Simple pricing for Indian IT professionals. No hidden fees. Use what you need.
          </p>
        </div>

        {error && (
          <p className="text-center text-red-600 text-sm mb-4 bg-red-50 rounded-lg py-2 max-w-md mx-auto">
            {error}
          </p>
        )}

        <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`rounded-2xl border p-6 lg:p-8 flex flex-col ${
                plan.primary
                  ? 'border-teal-500 bg-white shadow-xl shadow-teal-500/10 ring-2 ring-teal-500'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <h2 className="font-display font-semibold text-lg text-slate-900">{plan.name}</h2>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-3xl font-bold text-slate-900">{plan.price}</span>
                <span className="text-slate-500 text-sm">{plan.period}</span>
              </div>
              <p className="mt-1 text-sm font-medium text-teal-600">{plan.reports}</p>
              <p className="mt-4 text-slate-600 text-sm leading-relaxed">{plan.description}</p>
              <div className="mt-8 flex-1" />
              {plan.isFree ? (
                <Link
                  to={user ? '/app' : '/login'}
                  className="block w-full py-3 rounded-xl text-center font-semibold transition bg-slate-100 hover:bg-slate-200 text-slate-800"
                >
                  {plan.cta}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => plan.planId && openRazorpay(plan.planId)}
                  disabled={!!loadingPlan}
                  className={`block w-full py-3 rounded-xl text-center font-semibold transition disabled:opacity-60 ${
                    plan.primary
                      ? 'bg-teal-600 hover:bg-teal-700 text-white shadow-lg shadow-teal-500/25'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                  }`}
                >
                  {loadingPlan === plan.planId ? 'Opening…' : plan.cta}
                </button>
              )}
            </div>
          ))}
        </div>

        <p className="text-center text-slate-500 text-sm mt-10">
          All plans include: match score, missing skills, improved bullet suggestions, tailored
          summary. PDF resume (max 3MB), JD up to 6,000 characters.
        </p>

        <div className="mt-8 text-center">
          <Link to="/" className="text-teal-600 hover:underline font-medium text-sm">
            ← Back to home
          </Link>
        </div>
      </main>
    </div>
  );
}
