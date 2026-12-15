import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowRight, Calculator, Layers, CalendarCheck, FileCheck2 } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="space-y-12 py-6">
      <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-brand-900 to-slate-900 px-6 py-14 text-white shadow-lg sm:px-12">
        <div className="max-w-3xl space-y-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-brand-100">
            <ShieldCheck className="h-4 w-4" />
            BFSI-02 • Transparent Life Insurance Planning & Digital Advisory
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
            Know the exact life cover your family needs — backed by transparent math, not guesswork.
          </h1>
          <p className="text-base text-slate-200 sm:text-lg">
            PolicyPlan guides you through Human Life Value (HLV) &amp; Needs Approach calculations, matches official catalogue plans, lets you tweak tenure and premiums in real time, and books verified human advisors.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/assess"
              className="flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3.5 text-sm font-bold text-white shadow hover:bg-brand-600"
            >
              Personalize for Me
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/explore"
              className="rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white hover:bg-white/20"
            >
              Explore Insurance Plans
            </Link>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            step: 'Stage 1',
            title: 'Guided Assessment',
            desc: 'Data-minimized intake with real-time validation and explicit Save vs. Use-Once privacy consent.',
            icon: Calculator,
            to: '/assess',
          },
          {
            step: 'Stage 2',
            title: 'HLV & Needs Breakdown',
            desc: 'Side-by-side comparison of HLV, Needs Approach, existing life cover, and net protection gap.',
            icon: ShieldCheck,
            to: '/coverage',
          },
          {
            step: 'Stage 3',
            title: 'Official Rate-Table Tweaker',
            desc: 'Filter 14 official plans and adjust sum assured, tenure, and riders against real rate schedules.',
            icon: Layers,
            to: '/recommendations',
          },
          {
            step: 'Stage 4',
            title: 'Digital Advisor Scheduler',
            desc: 'Browse 15 verified advisors by specialization and language, and lock an available time slot.',
            icon: CalendarCheck,
            to: '/advisors',
          },
        ].map(({ step, title, desc, icon: Icon, to }) => (
          <Link
            key={step}
            to={to}
            className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-brand-400 hover:shadow-md"
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="rounded-md bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700">
                {step}
              </span>
              <Icon className="h-5 w-5 text-slate-400 group-hover:text-brand-600" />
            </div>
            <h2 className="text-base font-bold text-slate-900">{title}</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{desc}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
