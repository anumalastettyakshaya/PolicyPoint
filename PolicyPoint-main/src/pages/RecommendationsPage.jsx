import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useJourney } from '../context/JourneyContext';
import JourneyStepper from '../components/layout/JourneyStepper';
import BenefitTweaker from '../components/products/BenefitTweaker';
import EmptyContractNotice from '../components/layout/EmptyContractNotice';

export default function RecommendationsPage() {
  const { recommendations, selectedProduct, setSelectedProduct, explanationMode } = useJourney();
  const [compareIds, setCompareIds] = useState([]);

  const activePlan = selectedProduct || recommendations[0] || null;

  const toggleCompare = (id) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  const comparedPlans = recommendations.filter((r) => compareIds.includes(r.productId));

  return (
    <div className="space-y-6">
      <JourneyStepper currentStage={3} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Stage 3: Personalized Plans & Benefit Tweaking</h1>
          <p className="text-sm text-slate-600">
            Rule-based matches from the official 14-product dataset with interactive rate-table sliders.
          </p>
        </div>
        <Link
          to="/advisors"
          className="flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-brand-700"
        >
          Book Digital Advisor
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {recommendations.length === 0 ? (
        <EmptyContractNotice
          title="No Personalized Recommendations Loaded"
          owner="Member C (feature/recommendation-engine)"
          expectedEndpoint="POST /api/engine/evaluate"
          details="Submit Stage 1 Assessment once Member C's product matcher is running. If no official plan meets eligibility/budget constraints, the engine's explicit explanation will display here."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {recommendations.map((plan) => {
              const isSelected = activePlan?.productId === plan.productId;
              return (
                <div
                  key={plan.productId}
                  className={`rounded-2xl border p-5 transition ${
                    isSelected
                      ? 'border-brand-600 bg-brand-50/40 shadow-md'
                      : 'border-slate-200 bg-white shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded bg-brand-100 px-2 py-0.5 text-xs font-bold text-brand-800">
                      {plan.productType}
                    </span>
                    <label className="flex items-center gap-1 text-xs text-slate-600">
                      <input
                        type="checkbox"
                        checked={compareIds.includes(plan.productId)}
                        onChange={() => toggleCompare(plan.productId)}
                      />
                      Compare
                    </label>
                  </div>

                  <h2 className="mt-2 text-base font-bold text-slate-900">{plan.productName}</h2>

                  {plan.matchReason && (
                    <div className="mt-2 flex items-start gap-1.5 text-xs text-emerald-800">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{plan.matchReason}</span>
                    </div>
                  )}

                  {plan.tradeOffs && (
                    <div className="mt-1.5 flex items-start gap-1.5 text-xs text-amber-800">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span>{plan.tradeOffs}</span>
                    </div>
                  )}

                  {explanationMode === 'experienced' && (
                    <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-2 text-[11px]">
                      <div>Cover: ₹{Number(plan.recommendedSumAssured || 0).toLocaleString('en-IN')}</div>
                      <div>Tenure: {plan.recommendedTenure} yrs</div>
                    </div>
                  )}

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(plan)}
                      className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      {isSelected ? 'Selected for Tweaking' : 'Tweak Benefits'}
                    </button>
                    <Link
                      to={`/plans/${plan.productId}`}
                      onClick={() => setSelectedProduct(plan)}
                      className="text-xs font-semibold text-brand-700 hover:underline"
                    >
                      Full Details
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Side-by-side Product Comparison Table */}
          {comparedPlans.length >= 2 && (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-3 text-sm font-bold text-slate-900">Side-by-Side Plan Comparison</h3>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2">Attribute</th>
                    {comparedPlans.map((p) => (
                      <th key={p.productId} className="py-2 font-bold text-slate-900">
                        {p.productName}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-2 font-medium text-slate-600">Category</td>
                    {comparedPlans.map((p) => (
                      <td key={p.productId} className="py-2">{p.productType}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 font-medium text-slate-600">Recommended Cover</td>
                    {comparedPlans.map((p) => (
                      <td key={p.productId} className="py-2">
                        ₹{Number(p.recommendedSumAssured || 0).toLocaleString('en-IN')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 font-medium text-slate-600">Match Reason</td>
                    {comparedPlans.map((p) => (
                      <td key={p.productId} className="py-2">{p.matchReason}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 font-medium text-slate-600">Exclusions / Trade-offs</td>
                    {comparedPlans.map((p) => (
                      <td key={p.productId} className="py-2">{p.tradeOffs || p.exclusions}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {activePlan && <BenefitTweaker product={activePlan} />}
        </>
      )}
    </div>
  );
}
