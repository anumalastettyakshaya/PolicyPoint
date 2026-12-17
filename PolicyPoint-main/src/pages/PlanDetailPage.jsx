import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useJourney } from '../context/JourneyContext';
import BenefitTweaker from '../components/products/BenefitTweaker';
import EmptyContractNotice from '../components/layout/EmptyContractNotice';

export default function PlanDetailPage() {
  const { productId } = useParams();
  const { selectedProduct, explanationMode } = useJourney();

  const plan = selectedProduct?.productId === productId ? selectedProduct : selectedProduct;

  if (!plan) {
    return (
      <div className="space-y-4">
        <Link to="/explore" className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700">
          <ArrowLeft className="h-4 w-4" /> Back to Catalogue
        </Link>
        <EmptyContractNotice
          title={`Plan Details Not Loaded (${productId})`}
          owner="Member C (feature/recommendation-engine)"
          expectedEndpoint={`GET /api/products/${productId}`}
          details="Select a product from the Catalogue or Recommendations screen once Member C's product dataset endpoint is active."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link to="/recommendations" className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700">
        <ArrowLeft className="h-4 w-4" /> Back to Recommendations
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="rounded bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700">
              {plan.productType} • {plan.productId}
            </span>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">{plan.productName}</h1>
          </div>
          <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
            View Mode: {explanationMode === 'beginner' ? 'Explain Simply (Beginner)' : 'Compact (Experienced)'}
          </span>
        </div>

        <p className="mt-3 text-sm text-slate-700">{plan.description || plan.summary}</p>

        {explanationMode === 'beginner' && plan.beginnerExplanation && (
          <div className="mt-4 rounded-xl border border-brand-100 bg-brand-50/60 p-4 text-xs text-slate-800">
            <p className="font-bold text-brand-900">Plain-Language Guide</p>
            <p className="mt-1 leading-relaxed">{plan.beginnerExplanation}</p>
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-4">
            <h3 className="text-xs font-bold uppercase text-slate-500">Key Benefits & Eligibility</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">{plan.benefits || 'Populated from official products.json'}</p>
          </div>
          <div className="rounded-xl border border-rose-100 bg-rose-50/40 p-4">
            <h3 className="text-xs font-bold uppercase text-rose-700">Exclusions, Waiting Periods & Conditions</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">{plan.exclusions || 'Populated from official products.json'}</p>
          </div>
        </div>
      </div>

      <BenefitTweaker product={plan} />
    </div>
  );
}
