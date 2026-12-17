import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';

const STAGES = [
  { id: 1, name: 'Assessment Questionnaire', path: '/assess' },
  { id: 2, name: 'Coverage & Gap Breakdown', path: '/coverage' },
  { id: 3, name: 'Product Selection & Tweaking', path: '/recommendations' },
  { id: 4, name: 'Digital Advisory Booking', path: '/advisors' },
];

export default function JourneyStepper({ currentStage }) {
  return (
    <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        {STAGES.map((stage) => {
          const isCompleted = stage.id < currentStage;
          const isCurrent = stage.id === currentStage;
          return (
            <Link
              key={stage.id}
              to={stage.path}
              className={`flex items-center gap-3 rounded-lg border p-2.5 transition ${
                isCurrent
                  ? 'border-brand-600 bg-brand-50/70 text-brand-900'
                  : isCompleted
                  ? 'border-emerald-200 bg-emerald-50/40 text-emerald-900'
                  : 'border-slate-100 bg-slate-50 text-slate-500 hover:bg-slate-100'
              }`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  isCurrent
                    ? 'bg-brand-600 text-white'
                    : isCompleted
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {isCompleted ? <CheckCircle2 className="h-4 w-4" /> : stage.id}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider opacity-75">
                  Stage {stage.id}
                </p>
                <p className="truncate text-xs font-semibold">{stage.name}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
