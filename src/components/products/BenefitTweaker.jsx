import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Sliders, AlertTriangle, CheckCircle } from 'lucide-react';
import { engineAdapter } from '../../services/engineServiceAdapter';
import { useJourney } from '../../context/JourneyContext';
import { evaluateWeb } from '../../engine/webAdapter';
import { useTranslation } from 'react-i18next';

const formatINR = (value) =>
  value == null
    ? '—'
    : `₹${Math.round(Number(value) || 0).toLocaleString('en-IN')}`;

const formatSignedINR = (value) =>
  `${value > 0 ? '+' : value < 0 ? '-' : ''}${formatINR(Math.abs(value))}`;

export default function BenefitTweaker({ product }) {
  const { assessment, explanationMode } = useJourney();
  const { t } = useTranslation();

  const minCover = Number(product?.minSumAssured) || 500000;
  const maxCover = Number(product?.maxSumAssured) || 50000000;
  const coverStep = Number(product?.sumAssuredStep) || 500000;
  const minTenure = Number(product?.minTenure) || 5;
  const maxTenure = Number(product?.maxTenure) || 40;

  const [sumAssured, setSumAssured] = useState(product?.recommendedSumAssured || minCover);
  const [tenure, setTenure] = useState(product?.recommendedTenure || Number(assessment.desiredTenure) || minTenure);
  const [paymentFrequency, setPaymentFrequency] = useState(assessment.paymentFrequency || 'Annual');
  const [selectedRiders, setSelectedRiders] = useState([]);
  const [quoteRecord, setQuoteRecord] = useState(null);
  const [loadingKey, setLoadingKey] = useState(null);
  const previousQuote = useRef(null);
  const evaluation = useMemo(() => evaluateWeb(assessment), [assessment]);
  const calculatedNeed = evaluation.valid ? evaluation.gapClosure?.gap ?? 0 : 0;
  const quoteKey = JSON.stringify({
    productId: product?.productId,
    sumAssured,
    tenure,
    paymentFrequency,
    selectedRiders,
    age: assessment.age,
    gender: assessment.gender,
    smoker: assessment.smoker,
  });

  useEffect(() => {
    if (!product?.productId) return;
    let active = true;

    const fetchOfficialRate = async () => {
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
          assessment,
        });
        if (active) {
          const prior = previousQuote.current;
          const change =
            res.available &&
            prior &&
            Number.isFinite(res.monthlyEquivalent) &&
            Number.isFinite(res.totalPremiumsOverTerm) &&
            Number.isFinite(prior.monthlyEquivalent) &&
            Number.isFinite(prior.totalPremiumsOverTerm)
              ? {
                  monthly: res.monthlyEquivalent - prior.monthlyEquivalent,
                  total: res.totalPremiumsOverTerm - prior.totalPremiumsOverTerm,
                  years: tenure - prior.tenure,
                }
              : null;
          if (res.available) {
            previousQuote.current = {
              monthlyEquivalent: res.monthlyEquivalent,
              totalPremiumsOverTerm: res.totalPremiumsOverTerm,
              tenure,
            };
          }
          setQuoteRecord({ key: quoteKey, quote: res, change, error: null });
        }
      } catch (err) {
        if (active) {
          setQuoteRecord({ key: quoteKey, quote: null, change: null, error: err.message });
        }
      } finally {
        if (active) setLoadingKey(null);
      }
    };

    setLoadingKey(quoteKey);
    const timer = setTimeout(fetchOfficialRate, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [product?.productId, sumAssured, tenure, paymentFrequency, selectedRiders, assessment, quoteKey]);

  if (!product) return null;

  const quoteIsCurrent = quoteRecord?.key === quoteKey;
  const loading =
    Boolean(product?.productId) &&
    (loadingKey === quoteKey || !quoteIsCurrent);
  const quote = quoteIsCurrent ? quoteRecord.quote : null;
  const error = quoteIsCurrent ? quoteRecord.error : null;
  const quoteChange = quoteIsCurrent ? quoteRecord.change : null;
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
              <span className="text-brand-700">{formatINR(sumAssured)}</span>
            </div>
            <input
              id="benefit-tweaker-cover"
              type="range"
              min={minCover}
              max={maxCover}
              step={coverStep}
              value={sumAssured}
              onChange={(e) => setSumAssured(Number(e.target.value))}
              aria-label={t('recommendations.sliderPricing.coverControl')}
              className="w-full accent-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-800"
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
              id="benefit-tweaker-tenure"
              type="range"
              min={minTenure}
              max={maxTenure}
              step={1}
              value={tenure}
              onChange={(e) => setTenure(Number(e.target.value))}
              aria-label={t('recommendations.sliderPricing.tenureControl')}
              className="w-full accent-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-800"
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
            <p className="text-sm text-slate-500" aria-live="polite">
              {t('recommendations.sliderPricing.loading')}
            </p>
          ) : error ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              {t('recommendations.sliderPricing.quoteError', { error })}
            </div>
          ) : quote && quote.available === false ? (
            <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
              <div className="flex items-center gap-1.5 font-bold text-amber-800">
                <AlertTriangle className="h-4 w-4" />
                {t('recommendations.sliderPricing.unavailable')}
              </div>
              <p>{quote.reason || t('recommendations.sliderPricing.unavailableFallback')}</p>
            </div>
          ) : quote ? (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <CheckCircle className="h-4 w-4" />
                {t('recommendations.sliderPricing.verified')}
              </div>
              <div>
                <p className="text-xs text-slate-500">
                  {t('recommendations.sliderPricing.monthlyEquivalent')}
                </p>
                <p className="text-2xl font-extrabold text-slate-900">
                  {formatINR(quote.monthlyEquivalent)}
                </p>
              </div>
              <p className="text-xs text-slate-600">
                {t('recommendations.sliderPricing.totalPremium', {
                  amount: formatINR(quote.totalPremiumsOverTerm),
                })}
              </p>
              {quote.riderPremium > 0 && (
                <div className="flex justify-between text-xs text-slate-600">
                  <span>{t('recommendations.sliderPricing.ridersTotal')}</span>
                  <span>+ {formatINR(quote.riderPremium)}</span>
                </div>
              )}
              {quoteChange && (
                <p className="border-t border-slate-200 pt-2 text-xs font-semibold text-slate-700" aria-live="polite">
                  {quoteChange.years !== 0
                    ? t('recommendations.sliderPricing.tenureDelta', {
                        years: `${quoteChange.years > 0 ? '+' : ''}${quoteChange.years}`,
                        monthly: formatSignedINR(quoteChange.monthly),
                        total: formatSignedINR(quoteChange.total),
                      })
                    : t('recommendations.sliderPricing.premiumDelta', {
                        monthly: formatSignedINR(quoteChange.monthly),
                        total: formatSignedINR(quoteChange.total),
                      })}
                </p>
              )}
              {calculatedNeed > 0 && sumAssured < calculatedNeed && (
                <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
                  {t('recommendations.sliderPricing.belowNeedWarning', {
                    cover: formatINR(sumAssured),
                    need: formatINR(calculatedNeed),
                  })}
                </p>
              )}
              {product.productType === 'ULIP' && quote.ulipBreakdown && (
                <div className="rounded-lg bg-white p-2.5 text-[11px] text-slate-600">
                  <p className="font-semibold text-slate-800">ULIP Charge Breakdown</p>
                  <p>Mortality Charge: ₹{quote.ulipBreakdown.mortalityCharge} • Fund: {quote.ulipBreakdown.fundName}</p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              {t('recommendations.sliderPricing.adjustHint')}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
