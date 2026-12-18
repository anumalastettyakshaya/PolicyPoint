import PlanName from "../components/PlanName";
import React, { useState, useEffect, useMemo, useRef } from "react";
import { useParams, Link, useLocation, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { catalogue, evaluateWeb } from "../engine/webAdapter";
import { engineAdapter } from "../services/engineServiceAdapter";
import GapClosurePanel from "../components/GapClosurePanel";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  BarChart3,
} from "lucide-react";

const LIFE_EVENTS = [
  { id: "marriage", label: "Getting Married", extraCover: 2500000 },
  { id: "child", label: "Having a Child", extraCover: 5000000 },
  { id: "home_loan", label: "Taking a Home Loan", extraCover: 4000000 },
  { id: "parents", label: "Supporting Parents", extraCover: 2000000 },
];

const ADVISOR_SPECIALISATION_BY_PLAN_TYPE = {
  term: "term_protection",
  "term life": "term_protection",
  "whole life": "whole_life_and_legacy",
  endowment: "endowment_and_savings",
  ulip: "ulip_and_investments",
  "unit linked": "ulip_and_investments",
};

const formatLakhs = (val) => {
  const num = Number(val) || 0;
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`;
  return `₹${Math.round(num / 100000)} L`;
};

const formatINR = (val) => {
  if (val == null || val === "") return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(val));
};

const formatSignedINR = (value) =>
  `${value > 0 ? "+" : value < 0 ? "-" : ""}${formatINR(Math.abs(value))}`;

export default function PlanDetailPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { productId } = useParams();
  const { t } = useTranslation();
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedEvents, setSelectedEvents] = useState([]);
  const [assessmentForm] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("abhaya_assessment_form")) || {};
    } catch {
      return {};
    }
  });
  const [budgetOverride, setBudgetOverride] = useState(null);
  const [termOverride, setTermOverride] = useState(null);
  const [coverOverride, setCoverOverride] = useState(null);
  const [quoteRecord, setQuoteRecord] = useState(null);
  const [quoteLoadingKey, setQuoteLoadingKey] = useState(null);
  const previousQuote = useRef(null);

  const currentBudget =
    budgetOverride ?? (Number(assessmentForm.affordableMonthlyPremium) || 0);
  const currentTerm =
    termOverride ?? (Number(assessmentForm.desiredTenure) || null);
  const liveAssessment = useMemo(
    () => ({
      ...assessmentForm,
      affordableMonthlyPremium: currentBudget,
      desiredTenure: currentTerm ?? assessmentForm.desiredTenure,
    }),
    [assessmentForm, currentBudget, currentTerm],
  );
  const liveEvaluation = useMemo(
    () => evaluateWeb(liveAssessment),
    [liveAssessment],
  );
  const liveRecommendation = liveEvaluation?.valid
    ? liveEvaluation.recommendations.find(
        (recommendation) => String(recommendation.productId) === String(productId),
      )
    : null;
  const minCover = Number(
    liveRecommendation?.minSumAssured ?? plan?.minSumAssured,
  ) || 0;
  const maxCover = Math.max(
    minCover,
    Number(liveRecommendation?.maxSumAssured ?? plan?.maxSumAssured) || minCover,
  );
  const coverStep =
    Number(liveRecommendation?.sumAssuredStep ?? plan?.sumAssuredStep) || 100000;
  const minTerm = Number(liveRecommendation?.minTenure ?? plan?.minTenure);
  const maxTerm = Number(liveRecommendation?.maxTenure ?? plan?.maxTenure);
  const currentTermValue =
    termOverride ??
    liveRecommendation?.recommendedTenure ??
    (Number.isFinite(minTerm) ? minTerm : null);
  const currentCover = Math.min(
    maxCover,
    Math.max(
      minCover,
      coverOverride ??
        liveRecommendation?.recommendedSumAssured ??
        Number(plan?.minSumAssured) ??
        0,
    ),
  );
  const budgetMax = Math.max(
    currentBudget,
    liveEvaluation?.gapClosure?.budget_needed_monthly ?? 0,
    liveEvaluation?.budgetFallback?.monthly_premium ?? 0,
  );
  const paymentFrequency = assessmentForm.paymentFrequency || "Monthly";
  const quoteKey = JSON.stringify({
    productId: plan?.productId,
    sumAssured: currentCover,
    tenure: currentTermValue,
    paymentFrequency,
    assessment: liveAssessment,
  });

  useEffect(() => {
    if (!plan?.productId) return;
    let active = true;
    setQuoteLoadingKey(quoteKey);
    const timer = setTimeout(async () => {
      try {
        const quote = await engineAdapter.recalculatePremium({
          productId: plan.productId,
          sumAssured: currentCover,
          tenure: currentTermValue,
          paymentFrequency,
          riderIds: [],
          age: Number(liveAssessment.age),
          gender: liveAssessment.gender,
          smoker: Boolean(liveAssessment.smoker),
          assessment: liveAssessment,
        });
        if (active) {
          const previous = previousQuote.current;
          const change =
            quote.available &&
            previous &&
            Number.isFinite(quote.monthlyEquivalent) &&
            Number.isFinite(quote.totalPremiumsOverTerm) &&
            Number.isFinite(previous.monthlyEquivalent) &&
            Number.isFinite(previous.totalPremiumsOverTerm)
              ? {
                  monthly: quote.monthlyEquivalent - previous.monthlyEquivalent,
                  total:
                    quote.totalPremiumsOverTerm -
                    previous.totalPremiumsOverTerm,
                  years: Number(currentTermValue) - previous.tenure,
                }
              : null;
          if (quote.available) {
            previousQuote.current = {
              monthlyEquivalent: quote.monthlyEquivalent,
              totalPremiumsOverTerm: quote.totalPremiumsOverTerm,
              tenure: Number(currentTermValue),
            };
          }
          setQuoteRecord({ key: quoteKey, quote, change, error: null });
        }
      } catch (error) {
        if (active) {
          setQuoteRecord({
            key: quoteKey,
            quote: null,
            change: null,
            error: error.message,
          });
        }
      } finally {
        if (active) setQuoteLoadingKey(null);
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    plan?.productId,
    currentCover,
    currentTermValue,
    paymentFrequency,
    liveAssessment,
    quoteKey,
  ]);


  useEffect(() => {
    let mounted = true;
    async function loadPlan() {
      setLoading(true);
      // 1. Check official engine catalogue first for complete details & clean name
      const engineList = (() => {
        try {
          return catalogue() || [];
        } catch {
          return [];
        }
      })();

      const foundInEngine = engineList.find(
        (p) => String(p.productId) === String(productId)
      );

      if (foundInEngine && mounted) {
        setPlan(foundInEngine);
        setLoading(false);
        return;
      }

      // 2. Fallback to Supabase products table
      const { data } = await supabase
        .from("products")
        .select("*")
        .eq("product_id", productId)
        .maybeSingle();

      if (mounted) {
        if (data) {
          setPlan({
            productId: data.product_id || data.id,
            productName: data.product_name || data.name || "Life Insurance Plan",
            productType: data.product_type || data.category || data.type || "Life Insurance",
            summary:
              data.plain_language_summary ||
              data.summary ||
              data.description ||
              "Designed to provide reliable financial protection for your family.",
            benefits: data.benefits || data.death_benefit || data.key_features || "",
            exclusions: data.key_exclusions || data.exclusions || "",
            minEntryAge: data.min_entry_age ?? data.min_age ?? 18,
            maxEntryAge: data.max_entry_age ?? data.max_age ?? 65,
            minTenure: data.min_policy_term_years ?? data.min_tenure ?? "—",
            maxTenure: data.max_policy_term_years ?? data.max_tenure ?? "—",
            minSumAssured: data.min_sum_assured_inr ?? data.min_sum_assured ?? null,
            maxSumAssured: data.max_sum_assured_inr ?? data.max_sum_assured ?? null,
          });
        } else {
          setPlan(null);
        }
        setLoading(false);
      }
    }
    loadPlan();
    return () => {
      mounted = false;
    };
  }, [productId]);

  const toggleEvent = (id) => {
    setSelectedEvents((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const baseCover = 10000000; // ₹1 Cr baseline for visual comparison
  const adjustedCover = useMemo(() => {
    const extra = LIFE_EVENTS.filter((e) => selectedEvents.includes(e.id)).reduce(
      (sum, e) => sum + e.extraCover,
      0
    );
    return baseCover + extra;
  }, [selectedEvents]);
  const cameFromRecommendations = location.state?.from === "recommendations";
  const planType = String(plan?.productType || "").toLowerCase();
  const advisorSpecialisation =
    ADVISOR_SPECIALISATION_BY_PLAN_TYPE[planType] ||
    (planType.includes("term") ? "term_protection" : undefined);
  const quoteIsCurrent = quoteRecord?.key === quoteKey;
  const quoteLoading =
    Boolean(plan?.productId) &&
    (quoteLoadingKey === quoteKey || !quoteIsCurrent);
  const currentQuote = quoteIsCurrent ? quoteRecord.quote : null;
  const quoteError = quoteIsCurrent ? quoteRecord.error : null;
  const quoteChange = quoteIsCurrent ? quoteRecord.change : null;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFF8F0] px-4 py-20 text-center text-sm text-abhaya-ink/70">
        Loading plan details...
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="min-h-screen bg-[#FFF8F0] px-4 py-20 text-center">
        <p className="text-lg font-extrabold text-abhaya-maroon">Plan not found.</p>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="abhaya-btn-primary mt-4 inline-flex items-center gap-2 px-6 py-2.5 text-sm"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Explore Plans
        </button>
      </div>
    );
  }

  const chartMaxCover = Math.max(baseCover, adjustedCover, 1);
  const diff = adjustedCover - baseCover;
  const planFilterParam = encodeURIComponent(
    plan.productType || plan.category || plan.productName || ""
  );
  const baseHeight = Math.max(12, Math.round((baseCover / chartMaxCover) * 100));
  const adjHeight = Math.max(12, Math.round((adjustedCover / chartMaxCover) * 100));

  return (
    <div className="min-h-screen bg-[#FFF8F0] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-8">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-abhaya-maroon hover:text-abhaya-orange"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Explore Plans
        </button>

        {/* 1. HEADER: ONLY THE PLAN NAME */}
        <div className="rounded-3xl bg-abhaya-maroon p-5 text-white shadow-md sm:p-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-abhaya-peach">
            <ShieldCheck className="h-3.5 w-3.5" /> {plan.productType || "Life Insurance"}
          </span>
          <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl"><PlanName name={plan.productName} /></h1>
          <p className="mt-2 max-w-2xl text-sm text-abhaya-cream/90">
            {plan.summary}
          </p>
        </div>

        <aside
          aria-label="Fictional sample product notice"
          className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950"
        >
          <p className="font-extrabold">Fictional Sample Product – Demonstration Only</p>
          <p className="mt-1 text-sm">
            These details are fictional demonstration content, not an offer, policy document, or official insurance product disclosure.
          </p>
        </aside>

        {/* Key Specs Grid */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-abhaya-peach/60 bg-white p-5 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wide text-abhaya-ink/60">
              Entry Age
            </p>
            <p className="mt-1 text-lg font-extrabold text-abhaya-maroon">
              {plan.minEntryAge}–{plan.maxEntryAge} Years
            </p>
          </div>
          <div className="rounded-2xl border border-abhaya-peach/60 bg-white p-5 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wide text-abhaya-ink/60">
              Policy Term
            </p>
            <p className="mt-1 text-lg font-extrabold text-abhaya-maroon">
              {plan.minTenure ?? "—"}–{plan.maxTenure ?? "—"} Years
            </p>
          </div>
          <div className="rounded-2xl border border-abhaya-peach/60 bg-white p-5 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wide text-abhaya-ink/60">
              Sum Assured Range
            </p>
            <p className="mt-1 text-lg font-extrabold text-abhaya-maroon">
              {formatINR(plan.minSumAssured)} – {formatINR(plan.maxSumAssured)}
            </p>
          </div>
        </div>

        {/* Life Events Selector */}
        <div className="rounded-3xl border border-abhaya-peach/60 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-abhaya-maroon">
            <Sparkles className="h-5 w-5 text-abhaya-orange" /> Simulate Life Events
          </h2>
          <p className="mt-1 text-xs text-abhaya-ink/65">
            Toggle upcoming milestones to see how your recommended cover grows.
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {LIFE_EVENTS.map((ev) => {
              const active = selectedEvents.includes(ev.id);
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => toggleEvent(ev.id)}
                  className={`rounded-full border px-4 py-2 text-xs font-bold transition ${
                    active
                      ? "border-abhaya-orange bg-abhaya-orange text-white shadow-sm"
                      : "border-abhaya-peach bg-[#FFF9F2] text-abhaya-maroon hover:border-abhaya-orange"
                  }`}
                >
                  {ev.label} (+{formatLakhs(ev.extraCover)})
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. UPGRADED VERTICAL COVER COMPARISON CHART */}
        <div className="rounded-3xl border border-abhaya-peach/60 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-abhaya-maroon">
                <BarChart3 className="h-5 w-5 text-abhaya-orange" /> Cover Comparison Chart (Now vs. Selected Life Events)
              </h3>
              <p className="text-xs text-abhaya-ink/65">
                Compare your current base cover against adjusted protection needs.
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                diff > 0
                  ? "bg-orange-100 text-abhaya-orange"
                  : "bg-abhaya-cream text-abhaya-maroon"
              }`}
            >
              {diff > 0 ? `+${formatLakhs(diff)} Additional Cover Needed` : "No Extra Cover Change"}
            </span>
          </div>

          <div className="flex items-end gap-2 sm:gap-4">
            {/* Y-Axis */}
            <div className="flex h-56 flex-col justify-between pb-1 text-right text-[11px] font-bold text-abhaya-ink/50">
              <span>{formatLakhs(chartMaxCover)}</span>
              <span>{formatLakhs(chartMaxCover * 0.75)}</span>
              <span>{formatLakhs(chartMaxCover * 0.5)}</span>
              <span>{formatLakhs(chartMaxCover * 0.25)}</span>
              <span>₹0</span>
            </div>

            {/* Plot Area */}
            <div className="relative flex h-56 min-w-0 flex-1 items-end justify-center gap-5 border-b-2 border-l-2 border-abhaya-maroon/30 px-2 sm:gap-24 sm:px-6">
              {/* Horizontal dashed gridlines */}
              <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div
                    key={i}
                    className={`w-full ${
                      i === 5
                        ? "border-transparent"
                        : "border-t border-dashed border-abhaya-peach/70"
                    }`}
                  />
                ))}
              </div>

              {/* Bar 1: Base Cover */}
              <div className="relative z-10 flex h-full w-20 flex-col items-center justify-end sm:w-28">
                <span className="mb-1.5 text-sm font-extrabold text-abhaya-maroon">
                  {formatLakhs(baseCover)}
                </span>
                <div
                  className="w-full rounded-t-2xl bg-gradient-to-t from-abhaya-maroon to-rose-700 shadow-md transition-all duration-500"
                  style={{ height: `${baseHeight}%` }}
                />
              </div>

              {/* Bar 2: Adjusted Cover */}
              <div className="relative z-10 flex h-full w-20 flex-col items-center justify-end sm:w-28">
                <span className="mb-1.5 text-sm font-extrabold text-abhaya-orange">
                  {formatLakhs(adjustedCover)}
                </span>
                <div
                  className="w-full rounded-t-2xl bg-gradient-to-t from-abhaya-orange to-amber-400 shadow-md transition-all duration-500"
                  style={{ height: `${adjHeight}%` }}
                />
              </div>
            </div>
          </div>

          {/* X-Axis Labels */}
          <div className="mt-3 flex justify-center gap-5 pl-10 sm:gap-24 sm:pl-12">
            <div className="w-20 text-center text-xs font-extrabold text-abhaya-maroon sm:w-28">
              Base Cover
              <div className="text-[10px] font-semibold text-abhaya-ink/55">(Right Now)</div>
            </div>
            <div className="w-20 text-center text-xs font-extrabold text-abhaya-orange sm:w-28">
              Adjusted Cover
              <div className="text-[10px] font-semibold text-abhaya-ink/55">(With Life Events)</div>
            </div>
          </div>
        </div>

        {liveEvaluation?.valid && liveEvaluation.gapClosure && (
          <>
            <section className="rounded-3xl border border-abhaya-peach/60 bg-white p-6 shadow-sm sm:p-8">
              <h2 className="text-lg font-extrabold text-abhaya-maroon">
                {t("recommendations.gapClosure.exploreTitle")}
              </h2>
              <p className="mt-1 text-xs text-abhaya-ink/70">
                {t("recommendations.gapClosure.exploreHint")}
              </p>
              <div className="mt-5 grid gap-5 md:grid-cols-3">
                {budgetMax > 0 && (
                  <label className="block text-xs font-bold text-abhaya-maroon">
                    <span className="flex items-center justify-between gap-2">
                      {t("recommendations.gapClosure.budgetControl")}
                      <span>{formatINR(currentBudget)}</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={budgetMax}
                      step={100}
                      value={currentBudget}
                      onChange={(event) => setBudgetOverride(Number(event.target.value))}
                      aria-label={t("recommendations.gapClosure.budgetControl")}
                      className="mt-2 w-full accent-[#E9792F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-abhaya-maroon"
                    />
                  </label>
                )}
                {Number.isFinite(minTerm) &&
                  Number.isFinite(maxTerm) &&
                  maxTerm > minTerm && (
                    <label className="block text-xs font-bold text-abhaya-maroon">
                      <span className="flex items-center justify-between gap-2">
                        {t("recommendations.gapClosure.termControl")}
                        <span>{currentTermValue} {t("recommendations.gapClosure.years")}</span>
                      </span>
                      <input
                        type="range"
                        min={minTerm}
                        max={maxTerm}
                        step={1}
                        value={currentTermValue}
                        onChange={(event) => setTermOverride(Number(event.target.value))}
                        aria-label={t("recommendations.gapClosure.termControl")}
                        className="mt-2 w-full accent-[#E9792F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-abhaya-maroon"
                      />
                    </label>
                  )}
                {liveEvaluation.gapClosure.gap > 0 && maxCover > minCover && (
                  <label className="block text-xs font-bold text-abhaya-maroon">
                    <span className="flex items-center justify-between gap-2">
                      {t("recommendations.gapClosure.coverControl")}
                      <span>{formatINR(currentCover)}</span>
                    </span>
                    <input
                      type="range"
                      min={minCover}
                      max={maxCover}
                      step={coverStep}
                      value={currentCover}
                      onChange={(event) => setCoverOverride(Number(event.target.value))}
                      aria-label={t("recommendations.gapClosure.coverControl")}
                      className="mt-2 w-full accent-[#E9792F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-abhaya-maroon"
                    />
                  </label>
                )}
              </div>
            </section>
            <GapClosurePanel
              gapClosure={liveEvaluation.gapClosure}
              budgetFallback={liveEvaluation.budgetFallback}
              progressCover={currentCover}
              budget={currentBudget}
            />
            <section
              className="mt-5 rounded-2xl border border-abhaya-peach/60 bg-white p-5 shadow-sm"
              aria-live="polite"
            >
              <h3 className="text-sm font-extrabold text-abhaya-maroon">
                {t("recommendations.sliderPricing.title")}
              </h3>
              {quoteLoading ? (
                <p className="mt-2 text-sm text-abhaya-ink/70">
                  {t("recommendations.sliderPricing.loading")}
                </p>
              ) : quoteError ? (
                <p role="alert" className="mt-2 text-sm text-red-700">
                  {t("recommendations.sliderPricing.quoteError", {
                    error: quoteError,
                  })}
                </p>
              ) : currentQuote?.available === false ? (
                <div className="mt-2 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                  <p className="font-bold">
                    {t("recommendations.sliderPricing.unavailable")}
                  </p>
                  <p className="mt-1">
                    {currentQuote.reason ||
                      t("recommendations.sliderPricing.unavailableFallback")}
                  </p>
                </div>
              ) : currentQuote?.available ? (
                <div className="mt-2 space-y-2">
                  <p className="text-sm font-semibold text-emerald-700">
                    {t("recommendations.sliderPricing.verified")}
                  </p>
                  <p className="text-sm text-abhaya-ink">
                    {t("recommendations.sliderPricing.monthlyEquivalent")}:{" "}
                    <strong>{formatINR(currentQuote.monthlyEquivalent)}</strong>
                  </p>
                  <p className="text-xs text-abhaya-ink/70">
                    {t("recommendations.sliderPricing.totalPremium", {
                      amount: formatINR(currentQuote.totalPremiumsOverTerm),
                    })}
                  </p>
                  {quoteChange && (
                    <p className="border-t border-abhaya-peach/60 pt-2 text-xs font-semibold text-abhaya-ink/80">
                      {quoteChange.years !== 0
                        ? t("recommendations.sliderPricing.tenureDelta", {
                            years: `${quoteChange.years > 0 ? "+" : ""}${quoteChange.years}`,
                            monthly: formatSignedINR(quoteChange.monthly),
                            total: formatSignedINR(quoteChange.total),
                          })
                        : t("recommendations.sliderPricing.premiumDelta", {
                            monthly: formatSignedINR(quoteChange.monthly),
                            total: formatSignedINR(quoteChange.total),
                          })}
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-2 text-sm text-abhaya-ink/70">
                  {t("recommendations.sliderPricing.adjustHint")}
                </p>
              )}
              {liveEvaluation.gapClosure.gap > 0 &&
                currentCover < liveEvaluation.gapClosure.gap && (
                  <p className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
                    {t("recommendations.sliderPricing.belowNeedWarning", {
                      cover: formatINR(currentCover),
                      need: formatINR(liveEvaluation.gapClosure.gap),
                    })}
                  </p>
                )}
            </section>
          </>
        )}

        {/* Benefits & Exclusions */}
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-abhaya-peach/60 bg-white p-6 shadow-sm">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-abhaya-maroon">
              <CheckCircle2 className="h-4 w-4 text-green-600" /> Key Benefits
            </h3>
            <p className="mt-2 text-sm leading-6 text-abhaya-ink/80">
              {plan.benefits || "Comprehensive life protection and financial security for your family."}
            </p>
          </div>
          <div className="rounded-2xl border border-abhaya-peach/60 bg-white p-6 shadow-sm">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-abhaya-maroon">
              <AlertTriangle className="h-4 w-4 text-amber-600" /> Key Exclusions &amp; Notes
            </h3>
            <p className="mt-2 text-sm leading-6 text-abhaya-ink/80">
              {plan.exclusions || "Standard policy terms, waiting periods, and underwriting rules apply."}
            </p>
          </div>
        </div>

        {/* 3. BOTTOM DIALOG BOX */}
        <div className="rounded-2xl border-2 border-abhaya-peach bg-[#FFF9F2] p-6 text-abhaya-maroon shadow-sm">
          {cameFromRecommendations ? (
            <>
              <h3 className="text-base font-extrabold">
                Ready to talk to a specialist for this plan?
              </h3>
              <p className="mt-1.5 text-sm leading-6 text-abhaya-ink/80">
                Connect directly with advisors specialized in{" "}
                <strong>{plan.productType || plan.productName}</strong> to review coverage,
                riders, and next steps.
              </p>
              <Link
                to={`/advisors?plan=${planFilterParam}`}
                state={{
                  planSpecialisation: advisorSpecialisation,
                  planName: plan.productName,
                }}
                className="abhaya-btn-primary mt-4 inline-flex items-center gap-2 px-6 py-2.5 text-sm"
              >
                Book Advisor for this Plan <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          ) : (
            <>
              <h3 className="text-base font-extrabold">
                Want to take this plan or book an advisor?
              </h3>
              <p className="mt-1.5 text-sm leading-6 text-abhaya-ink/80">
                To proceed with this policy or schedule a consultation with a verified advisor,
                please enter your basic details in <strong>Get a Plan</strong> first. Once your
                profile is completed, you can check eligibility and book an advisor tailored to your
                needs.
              </p>
              <Link
                to="/assess"
                className="abhaya-btn-primary mt-4 inline-flex items-center gap-2 px-6 py-2.5 text-sm"
              >
                Go to Get a Plan <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

