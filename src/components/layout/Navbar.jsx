import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShieldCheck, Sparkles, BookOpen, Calculator, Layers, CalendarCheck, FileCheck2, MessageSquare } from 'lucide-react';
import { useJourney } from '../../context/JourneyContext';

export default function Navbar({ onToggleChat }) {
  const location = useLocation();
  const { user, explanationMode, setExplanationMode } = useJourney();

  const navItems = [
    { path: '/explore', label: 'Catalogue', icon: BookOpen },
    { path: '/assess', label: '1. Assessment', icon: Calculator },
    { path: '/coverage', label: '2. Cover & Gap', icon: ShieldCheck },
    { path: '/recommendations', label: '3. Plans & Tweaks', icon: Layers },
    { path: '/advisors', label: '4. Advisors', icon: CalendarCheck },
    { path: '/life-events', label: 'Life Events', icon: Sparkles },
    { path: '/claims-check', label: 'Claims Trust Test', icon: FileCheck2 },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="flex items-center gap-2 font-bold text-slate-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <span className="text-lg tracking-tight">PolicyPlan</span>
            <span className="ml-2 rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-brand-700">
              BFSI-02
            </span>
          </div>
        </Link>

        <nav className="flex flex-wrap items-center gap-1">
          {navItems.map(({ path, label, icon: Icon }) => {
            const active = location.pathname === path;
            return (
              <Link
                key={path}
                to={path}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {/* Beginner vs Experienced Mode Toggle (P1 Differentiator) */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setExplanationMode('beginner')}
              className={`rounded-md px-2 py-1 font-medium transition ${
                explanationMode === 'beginner' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600'
              }`}
              title="Explain terms in plain language"
            >
              Beginner
            </button>
            <button
              type="button"
              onClick={() => setExplanationMode('experienced')}
              className={`rounded-md px-2 py-1 font-medium transition ${
                explanationMode === 'experienced' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600'
              }`}
              title="Compact technical breakdown"
            >
              Experienced
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleChat}
            className="flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Plan Q&A
          </button>

          <Link
            to="/auth"
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            {user ? user.name || 'Account' : 'Login / Signup'}
          </Link>
        </div>
      </div>
    </header>
  );
}
