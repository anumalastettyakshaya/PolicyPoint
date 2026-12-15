import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { engineAdapter } from '../services/engineServiceAdapter';
import { useJourney } from '../context/JourneyContext';
import EmptyContractNotice from '../components/layout/EmptyContractNotice';

export default function ExploreCataloguePage() {
  const { setSelectedProduct } = useJourney();
  const [products, setProducts] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    engineAdapter
      .fetchOfficialCatalogue()
      .then((res) => setProducts(Array.isArray(res) ? res : res.products || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const categories = ['All', 'Term', 'Whole Life', 'Endowment', 'ULIP'];
  const filtered =
    categoryFilter === 'All'
      ? products
      : products.filter((p) => (p.productType || '').toLowerCase() === categoryFilter.toLowerCase());

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Official Insurance Product Catalogue</h1>
          <p className="text-sm text-slate-600">
            Browse all 14 official BFSI-02 plans before personalizing your protection profile.
          </p>
        </div>
        <Link
          to="/assess"
          className="flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-700"
        >
          Personalize for Me
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              categoryFilter === cat
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading official 14-product catalogue...</p>
      ) : error || products.length === 0 ? (
        <EmptyContractNotice
          title="Official 14-Product Catalogue Not Yet Connected"
          owner="Member C (feature/recommendation-engine) & Member A (feature/backend-database)"
          expectedEndpoint="GET /api/products"
          details={
            error ||
            'No synthetic test products are hardcoded in the frontend. Once Member C/A exposes the 14 official products from products.json / products.csv, they will render here automatically.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((plan) => (
            <div key={plan.productId} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700">
                    {plan.productType}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">{plan.productId}</span>
                </div>
                <h2 className="mt-2 text-base font-bold text-slate-900">{plan.productName}</h2>
                <p className="mt-1 text-xs text-slate-600">{plan.summary || plan.description}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-xs text-slate-500">
                  Entry Age: {plan.minEntryAge}–{plan.maxEntryAge} yrs
                </span>
                <Link
                  to={`/plans/${plan.productId}`}
                  onClick={() => setSelectedProduct(plan)}
                  className="text-xs font-semibold text-brand-700 hover:underline"
                >
                  View Plan Details →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
