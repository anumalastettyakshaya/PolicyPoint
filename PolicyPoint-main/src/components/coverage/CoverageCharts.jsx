import React from 'react';

const formatINR = (val) =>
  typeof val === 'number' && !Number.isNaN(val)
    ? `₹${val.toLocaleString('en-IN')}`
    : 'Awaiting Engine Data';

export default function CoverageCharts({ calculation }) {
  if (!calculation) return null;

  const {
    hlvCover = 0,
    needsCover = 0,
    recommendedRequiredCover = 0,
    existingLifeCover = 0,
    protectionGap = 0,
    needsBreakdown = [],
    assumptions = [],
  } = calculation;

  const maxBar = Math.max(hlvCover, needsCover, recommendedRequiredCover, existingLifeCover, 1);

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Human Life Value (HLV)</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{formatINR(hlvCover)}</p>
          <p className="mt-1 text-[11px] text-slate-500">Discounted future income contribution</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Needs Approach Cover</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{formatINR(needsCover)}</p>
          <p className="mt-1 text-[11px] text-slate-500">Liabilities + goals + living expenses − usable assets</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Existing Life Cover</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{formatINR(existingLifeCover)}</p>
          <p className="mt-1 text-[11px] text-slate-500">Excludes health, motor & home policies</p>
        </div>

        <div className="rounded-xl border border-brand-200 bg-brand-50 p-4 shadow-sm">
          <p className="text-xs font-semibold text-brand-800">Net Protection Gap</p>
          <p className="mt-1 text-2xl font-extrabold text-brand-900">
            {formatINR(Math.max(0, protectionGap))}
          </p>
          <p className="mt-1 text-[11px] text-brand-700">Additional cover required (floored at ₹0)</p>
        </div>
      </div>

      {/* Visual Comparison Bar Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-bold text-slate-900">HLV vs. Needs Approach vs. Protection Gap</h3>
          <div className="space-y-4">
            {[
              { label: 'HLV Estimated Cover', value: hlvCover, color: 'bg-indigo-600' },
              { label: 'Needs Approach Cover', value: needsCover, color: 'bg-brand-600' },
              { label: 'Existing Life Insurance', value: existingLifeCover, color: 'bg-emerald-500' },
              { label: 'Additional Cover Needed (Gap)', value: Math.max(0, protectionGap), color: 'bg-amber-500' },
            ].map((item) => (
              <div key={item.label}>
                <div className="mb-1 flex justify-between text-xs font-medium">
                  <span className="text-slate-700">{item.label}</span>
                  <span className="font-bold text-slate-900">{formatINR(item.value)}</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                    style={{ width: `${Math.min(100, Math.round((item.value / maxBar) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Financial Needs Breakdown */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-bold text-slate-900">Financial Needs Approach Breakdown</h3>
          {needsBreakdown.length === 0 ? (
            <p className="text-xs text-slate-500">
              Breakdown components will render automatically from Member C&apos;s <code>needsBreakdown</code> array.
            </p>
          ) : (
            <div className="space-y-2.5">
              {needsBreakdown.map((row, idx) => (
                <div key={idx} className="flex items-center justify-between border-b border-slate-100 pb-2 text-xs">
                  <span className="text-slate-700">{row.label}</span>
                  <span className={`font-semibold ${row.type === 'deduction' ? 'text-emerald-700' : 'text-slate-900'}`}>
                    {row.type === 'deduction' ? `− ${formatINR(row.amount)}` : formatINR(row.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Transparent Calculation Assumptions */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
        <h3 className="mb-2 text-sm font-bold text-slate-900">Documented Calculation Assumptions</h3>
        {assumptions.length === 0 ? (
          <p className="text-xs text-slate-600">
            Discount rate, income growth rate, retirement age, and inflation assumptions returned by Member C&apos;s engine appear here.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-2 text-xs text-slate-700 sm:grid-cols-2 lg:grid-cols-3">
            {assumptions.map((item, idx) => (
              <li key={idx} className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                <span className="font-semibold text-slate-900">{item.key}:</span> {item.value}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
