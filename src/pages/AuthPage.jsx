import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAdapter } from '../services/authServiceAdapter';
import { useJourney } from '../context/JourneyContext';

export default function AuthPage() {
  const navigate = useNavigate();
  const { setUser } = useJourney();
  const [isSignup, setIsSignup] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.email || !form.password || (isSignup && !form.name.trim())) {
      setError('Please complete all required fields.');
      return;
    }
    setLoading(true);
    try {
      const res = isSignup ? await authAdapter.signup(form) : await authAdapter.login(form);
      setUser(res.user || { email: form.email, name: form.name || form.email.split('@')[0] });
      navigate('/explore');
    } catch (err) {
      setError(`${err.message} — Awaiting Member A Supabase Auth endpoint.`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">
          {isSignup ? 'Create PolicyPlan Account' : 'Sign in to PolicyPlan'}
        </h1>
        <p className="mt-1 text-xs text-slate-600">
          Optional account access for saving profiles, bookings, and Claims Trust Test reports.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {isSignup && (
            <div>
              <label className="block text-xs font-semibold text-slate-700">Full Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700">Email Address</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Password</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {loading ? 'Authenticating...' : isSignup ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs">
          <button
            type="button"
            onClick={() => setIsSignup(!isSignup)}
            className="font-semibold text-brand-700 hover:underline"
          >
            {isSignup ? 'Already have an account? Sign in' : 'Need an account? Sign up'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/assess')}
            className="text-slate-600 hover:text-slate-900 hover:underline"
          >
            Continue as Guest →
          </button>
        </div>
      </div>
    </div>
  );
}
