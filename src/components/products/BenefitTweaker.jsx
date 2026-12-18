import React, { useState, useEffect } from 'react';
import { Sliders, AlertTriangle, CheckCircle } from 'lucide-react';
import { engineAdapter } from '../../services/engineServiceAdapter';
import { useJourney } from '../../context/JourneyContext';

export default function BenefitTweaker({ product }) {
  const { assessment, explanationMode } = useJourney();

  const minCover = product?.minSumAssured || 500000;
  const maxCover = product?.maxSumAssured || 50000000;
  const minTenure = product?.minTenure || 5;
  const maxTenure = product?.maxTenure || 40;

  const [sumAssured, setSumAssured] = useState(product?.recommendedSumAssured || minCover);
  const [tenure, setTenure] = useState(product?.recommendedTenure || Number(assessment.desiredTenure) || minTenure);
  const [paymentFrequency, setPaymentFrequency] = useState(assessment.paymentFrequency || 'Annual');
  const [selectedRiders, setSelectedRiders] = useState([]);
  const [quote, setQuote] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!product?.productId) return;
    let active = true;

    const fetchOfficialRate = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await engineAdapter.recalculatePremium({
          productId: product.productId,
          sumAssured,
          tenure,
          paymentFrequency,
          riderIds: selectedRiders,
          age: Number(assessment.age),
          gender: assessment.gender,
          smoker: Boolean(assessment.smoker),
        });
        if (active) setQuote(res);
      } catch (err) {
        if (active) {
          setQuote(null);
          setError(err.message);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    const timer = setTimeout(fetchOfficialRate, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [product, sumAssured, tenure, paymentFrequency, selectedRiders, assessment]);

  if (!product) return null;

  const toggleRider = (riderId) => {
    setSelectedRiders((prev) =>
      prev.includes(riderId) ? prev.filter((id) => id !== riderId) : [...prev, riderId]
    );
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
        <Sliders className="h-5 w-5 text-brand-600" />
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Interactive Benefit & Premium Tweaker — {product.productName}
          </h3>
          <p className="text-xs text-slate-500">
            All rates query Member C&apos;s official 39,588-row rate table & ULIP mortality engine. Unavailable combinations are flagged, never invented.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Controls */}
        <div className="space-y-5 lg:col-span-7">
          <div>
            <div className="mb-1 flex justify-between text-xs font-semibold">
              <span>Sum Assured (Life Cover)</span>
              <span className="text-brand-700">₹{Number(sumAssured).toLocaleString('en-IN')}</span>
            </div>
            <input
              type="range"
              min={minCover}
              max={maxCover}
              step={500000}
              value={sumAssured}
              onChange={(e) => setSumAssured(Number(e.target.value))}
              className="w-full accent-brand-600"
            />
            <div className="mt-1 flex justify-between text-[11px] text-slate-400">
              <span>₹{minCover.toLocaleString('en-IN')}</span>
              <span>₹{maxCover.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <div>
            <div className="mb-1 flex justify-between text-xs font-semibold">
              <span>Policy Tenure</span>
              <span className="text-brand-700">{tenure} Years</span>
            </div>
            <input
              type="range"
              min={minTenure}
              max={maxTenure}
              step={1}
              value={tenure}
              onChange={(e) => setTenure(Number(e.target.value))}
              className="w-full accent-brand-600"
            />
            <div className="mt-1 flex justify-between text-[11px] text-slate-400">
              <span>{minTenure} yrs</span>
              <span>{maxTenure} yrs</span>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Mode of Premium Payment</label>
            <div className="flex flex-wrap gap-2">
              {['Annual', 'Half-Yearly', 'Quarterly', 'Monthly'].map((freq) => (
                <button
                  key={freq}
                  type="button"
                  onClick={() => setPaymentFrequency(freq)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                    paymentFrequency === freq
                      ? 'border-brand-600 bg-brand-50 text-brand-700'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {freq}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Riders from Official Dataset */}
          {Array.isArray(product.availableRiders) && product.availableRiders.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold text-slate-700">Optional Official Riders</p>
              <div className="space-y-2">
                {product.availableRiders.map((r) => (
                  <label
                    key={r.riderId}
                    className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 p-2.5 text-xs hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedRiders.includes(r.riderId)}
                        onChange={() => toggleRider(r.riderId)}
                      />
                      <div>
                        <span className="font-semibold text-slate-900">{r.riderName}</span>
                        {explanationMode === 'beginner' && r.description && (
                          <p className="text-[11px] text-slate-500">{r.description}</p>
                        )}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Rate Table Output Panel */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-5 lg:col-span-5">
          {loading ? (
            <p className="text-sm text-slate-500">Querying official rate table...</p>
          ) : error ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              {error}
            </div>
          ) : quote && quote.available === false ? (
            <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
              <div className="flex items-center gap-1.5 font-bold text-amber-800">
                <AlertTriangle className="h-4 w-4" />
                Combination Unavailable in Official Rate Table
              </div>
              <p>{quote.reason || 'This specific age/tenure/sum-assured combination is not offered in the supplied rate schedule.'}</p>
            </div>
          ) : quote ? (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <CheckCircle className="h-4 w-4" />
                Verified Official Rate Table Match
              </div>
              <div>
                <p className="text-xs text-slate-500">Base Premium ({paymentFrequency})</p>
                <p className="text-2xl font-extrabold text-slate-900">
                  ₹{Number(quote.basePremium || 0).toLocaleString('en-IN')}
                </p>
              </div>
              {quote.riderPremium > 0 && (
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Selected Riders Total</span>
                  <span>+ ₹{Number(quote.riderPremium).toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="border-t border-slate-200 pt-2">
                <div className="flex justify-between text-sm font-bold text-brand-900">
                  <span>Total Payable Premium</span>
                  <span>₹{Number(quote.totalPremium || quote.basePremium || 0).toLocaleString('en-IN')}</span>
                </div>
              </div>
              {product.productType === 'ULIP' && quote.ulipBreakdown && (
                <div className="rounded-lg bg-white p-2.5 text-[11px] text-slate-600">
                  <p className="font-semibold text-slate-800">ULIP Charge Breakdown</p>
                  <p>Mortality Charge: ₹{quote.ulipBreakdown.mortalityCharge} • Fund: {quote.ulipBreakdown.fundName}</p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              Adjust sliders to fetch live rates from Member C&apos;s <code>/api/engine/quote</code> endpoint.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
