import React, { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { evaluateWeb } from "../engine/webAdapter";
import GapClosurePanel from "../components/GapClosurePanel";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  ArrowRight,
  Sparkles,
  BookOpen,
  BarChart3,
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";

const STORAGE_KEY = "abhaya_assessment_form";

const formatINR = (val) => {
  if (!val && val !== 0) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(val));
};

export default function RecommendationsPage() {
  const [mode, setMode] = useState("beginner"); // "beginner" | "experienced"
  const [budgetOverride, setBudgetOverride] = useState(null);
  const navigate = useNavigate();
  const { t } = useTranslation();

  const form = useMemo(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  }, []);
  const initialBudget = Number(form.affordableMonthlyPremium) || 0;
  const monthlyBudget = budgetOverride ?? initialBudget;

  // Run Member C's official deterministic recommendation engine
  const engineResult = useMemo(() => {
    try {
      return evaluateWeb(form, { budgetMonthly: monthlyBudget });
    } catch (err) {
      return { valid: false, error: err.message };
    }
  }, [form, monthlyBudget]);

  const rankedPlans = engineResult?.valid ? engineResult.recommendations || [] : [];
  const notRecommended = engineResult?.valid ? engineResult.notRecommended || [] : [];
  const budgetMax = Math.max(
    monthlyBudget,
    engineResult?.gapClosure?.budget_needed_monthly ?? 0,
    engineResult?.budgetFallback?.monthly_premium ?? 0,
  );

  return (
    <div className="min-h-screen bg-[#FFF8F0] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-bold text-abhaya-maroon hover:text-abhaya-orange"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Coverage Analysis
        </button>

        {/* Banner */}
        <div className="rounded-3xl bg-abhaya-maroon p-5 text-white shadow-md sm:p-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-abhaya-peach">
            <Sparkles className="h-3.5 w-3.5" /> Official Engine Recommendations
          </span>
          <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">Suggested Plans for You</h1>
          <p className="mt-1 text-sm text-abhaya-cream/90">
            Scored deterministically out of 100 (Protection Fit + Budget Fit + Purpose Fit + Tenure Fit).
          </p>
        </div>

        {engineResult?.valid && budgetMax > 0 && (
          <div className="mt-6 rounded-2xl border border-abhaya-peach/60 bg-white p-5 shadow-sm">
            <label
              htmlFor="recommendation-budget"
              className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-abhaya-maroon"
            >
              <span>{t("recommendations.gapClosure.budgetControl")}</span>
              <span>{formatINR(monthlyBudget)}</span>
            </label>
            <input
              id="recommendation-budget"
              type="range"
              min={0}
              max={budgetMax}
              step={100}
              value={monthlyBudget}
              onChange={(event) => setBudgetOverride(Number(event.target.value))}
              aria-label={t("recommendations.gapClosure.budgetControl")}
              className="mt-3 w-full accent-[#E9792F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-abhaya-maroon"
            />
          </div>
        )}

        {engineResult?.valid && (
          <GapClosurePanel
            gapClosure={engineResult.gapClosure}
            budgetFallback={engineResult.budgetFallback}
            budget={monthlyBudget}
          />
        )}

        {/* If form is incomplete / engine says invalid */}
        {!engineResult?.valid && (
          <div className="mt-8 rounded-2xl border border-amber-300 bg-amber-50 p-6 text-sm text-amber-900">
            <p className="font-extrabold">Complete your assessment to see real engine matches.</p>
            <p className="mt-1 text-xs">
              {engineResult?.error ||
                "Missing required profile fields (like age, gender, or income) needed by the recommendation engine."}
            </p>
            <Link
              to="/assess"
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-abhaya-maroon px-4 py-2 text-xs font-bold text-white hover:bg-abhaya-orange"
            >
              Go to Assessment <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {/* Mode Toggle */}
        {engineResult?.valid && rankedPlans.length > 0 && (
          <div className="mt-8 mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex w-fit items-center gap-1 rounded-full border border-abhaya-peach bg-white p-1.5 shadow-sm">
              <button
                type="button"
                onClick={() => setMode("beginner")}
                className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold transition ${
                  mode === "beginner"
                    ? "bg-abhaya-maroon text-white shadow-sm"
                    : "text-abhaya-maroon hover:bg-abhaya-cream/50"
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" /> Beginner View
              </button>
              <button
                type="button"
                onClick={() => setMode("experienced")}
                className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold transition ${
                  mode === "experienced"
                    ? "bg-abhaya-orange text-white shadow-sm"
                    : "text-abhaya-maroon hover:bg-abhaya-cream/50"
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" /> Experienced View
              </button>
            </div>
            <p className="text-xs font-semibold text-abhaya-ink/60">
              {mode === "beginner"
                ? "Visual chart & plain-language cards"
                : "Fast comparison table & score breakdown"}
            </p>
          </div>
        )}

        {/* BEGINNER VIEW: Vertical Match Score Bar Graph + Explained Cards */}
        {engineResult?.valid && rankedPlans.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-abhaya-peach/60 bg-white p-12 text-center text-sm text-abhaya-ink/70">
            <h2 className="text-lg font-extrabold text-abhaya-maroon">
              {t("recommendations.gapClosure.emptyTitle")}
            </h2>
            <p className="mx-auto mt-2 max-w-xl">
              {t("recommendations.gapClosure.emptyBody")}
            </p>
          </div>
        ) : engineResult?.valid && mode === "beginner" ? (
          <div className="space-y-8">
            {/* Bar Graph */}
            <div className="rounded-3xl border border-abhaya-peach/60 bg-white p-6 shadow-sm sm:p-8">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-extrabold text-abhaya-maroon">
                    <BarChart3 className="h-5 w-5 text-abhaya-orange" /> Match Score Bar Graph
                  </h2>
                  <p className="text-xs text-abhaya-ink/65">
                    Real rule-based scores from the recommendation engine (Y-axis: 0 to 100).
                  </p>
                </div>
                <div className="flex items-center gap-4 text-[11px] font-bold text-abhaya-ink/70">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-abhaya-orange" /> Top 3 Picks
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-abhaya-maroon" /> Other Matches
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto pb-2">
                <div className="min-w-[560px]">
                  <div className="flex items-end gap-3">
                    <div className="flex h-64 flex-col justify-between pr-1 text-right text-[11px] font-bold text-abhaya-ink/50">
                      <span>100%</span>
                      <span>75%</span>
                      <span>50%</span>
                      <span>25%</span>
                      <span>0%</span>
                    </div>

                    <div className="relative flex h-64 flex-1 items-end justify-around gap-3 border-b-2 border-l-2 border-abhaya-maroon/30 px-3">
                      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                        {[100, 75, 50, 25, 0].map((tick) => (
                          <div
                            key={tick}
                            className={`w-full ${
                              tick === 0
                                ? "border-transparent"
                                : "border-t border-dashed border-abhaya-peach/70"
                            }`}
                          />
                        ))}
                      </div>

                      {rankedPlans.map((plan, idx) => (
                        <Link
                          key={plan.productId}
                          to={`/plans/${plan.productId}`} state={{ from: "recommendations" }}
                          className="group relative z-10 flex h-full flex-1 flex-col items-center justify-end"
                          title={`${plan.productName}: ${plan.score}% Match`}
                        >
                          <span className="mb-1.5 text-xs font-extrabold text-abhaya-maroon transition group-hover:scale-110">
                            {plan.score}%
                          </span>
                          <div
                            className={`w-full max-w-[52px] rounded-t-xl shadow-sm transition-all duration-500 group-hover:brightness-110 ${
                              idx < 3
                                ? "bg-gradient-to-t from-abhaya-orange to-amber-400"
                                : "bg-gradient-to-t from-abhaya-maroon to-rose-700"
                            }`}
                            style={{ height: `${Math.max(4, plan.score)}%` }}
                          />
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-start gap-3 pl-10">
                    <div className="flex flex-1 justify-around gap-3 px-3">
                      {rankedPlans.map((plan) => (
                        <Link
                          key={plan.productId}
                          to={`/plans/${plan.productId}`} state={{ from: "recommendations" }}
                          className="flex-1 text-center text-[11px] font-bold leading-tight text-abhaya-maroon hover:text-abhaya-orange hover:underline"
                        >
                          {plan.productName.length > 16
                            ? `${plan.productName.slice(0, 15)}…`
                            : plan.productName}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Cards */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {rankedPlans.map((plan) => (
                <div key={plan.productId} className="abhaya-card flex flex-col justify-between p-6">
                  <div>
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className="abhaya-badge">{plan.productType}</span>
                      <span className="rounded-full bg-abhaya-cream px-2.5 py-0.5 text-xs font-extrabold text-abhaya-maroon">
                        {plan.score}% Match
                      </span>
                    </div>

                    <Link
                      to={`/plans/${plan.productId}`} state={{ from: "recommendations" }}
                      className="group inline-flex items-center gap-1.5 text-lg font-extrabold text-abhaya-maroon underline-offset-4 hover:text-abhaya-orange hover:underline"
                    >
                      {plan.productName}
                      <ExternalLink className="h-3.5 w-3.5 opacity-60 group-hover:opacity-100" />
                    </Link>

                    <p className="mt-2 text-sm font-semibold text-abhaya-ink/85">
                      Cover: {formatINR(plan.recommendedSumAssured)} • {plan.recommendedTenure} yrs
                    </p>
                    <p className="text-xs text-abhaya-ink/65">
                      {plan.monthlyPremium != null
                        ? `Est. ${formatINR(plan.monthlyPremium)}/month (${plan.paymentFrequency})`
                        : "Single premium option"}
                    </p>

                    <div className="mt-4 rounded-xl bg-[#FFF9F2] p-3 text-xs text-abhaya-ink/80">
                      <p className="flex items-center gap-1.5 font-bold text-abhaya-maroon">
                        <ShieldCheck className="h-3.5 w-3.5 text-abhaya-orange" />
                        Why it matches you
                      </p>
                      <p className="mt-1">{plan.matchReason}</p>
                    </div>

                    {plan.tradeOffs && (
                      <div className="mt-3 rounded-xl bg-amber-50 p-3 text-[11px] text-amber-900">
                        <p className="flex items-center gap-1 font-bold">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> Note
                        </p>
                        <p className="mt-0.5">{plan.tradeOffs}</p>
                      </div>
                    )}
                  </div>

                  <Link
                    to={`/plans/${plan.productId}`} state={{ from: "recommendations" }}
                    className="abhaya-btn-primary mt-5 inline-flex w-full items-center justify-center gap-2"
                  >
                    Open Plan &amp; Charts <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        ) : engineResult?.valid ? (
          /* EXPERIENCED VIEW: Fast, Compact Table Only */
          <div className="overflow-x-auto rounded-2xl border border-abhaya-peach/60 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="bg-abhaya-maroon text-xs uppercase tracking-wider text-white">
                <tr>
                  <th className="px-4 py-3.5">Plan Name</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5 text-center">Score</th>
                  <th className="px-4 py-3.5 text-center">P / B / Pu / T</th>
                  <th className="px-4 py-3.5">Recommended Cover</th>
                  <th className="px-4 py-3.5">Est. Monthly</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-abhaya-cream text-abhaya-ink/85">
                {rankedPlans.map((plan) => {
                  const sb = plan.scoreBreakdown || {};
                  return (
                    <tr key={plan.productId} className="transition hover:bg-[#FFF9F2]">
                      <td className="px-4 py-3.5">
                        <Link
                          to={`/plans/${plan.productId}`} state={{ from: "recommendations" }}
                          className="font-extrabold text-abhaya-maroon underline-offset-4 hover:text-abhaya-orange hover:underline"
                        >
                          {plan.productName}
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-semibold">{plan.productType}</td>
                      <td className="px-4 py-3.5 text-center">
                        <span className="rounded-full bg-abhaya-cream px-2.5 py-0.5 text-xs font-extrabold text-abhaya-maroon">
                          {plan.score}%
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-center font-mono text-xs">
                        {sb.protection_fit ?? 0}/{sb.budget_fit ?? 0}/{sb.purpose_fit ?? 0}/
                        {sb.tenure_fit ?? 0}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-semibold">
                        {formatINR(plan.recommendedSumAssured)} ({plan.recommendedTenure} yrs)
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        {plan.monthlyPremium != null ? formatINR(plan.monthlyPremium) : "—"}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Link
                          to={`/plans/${plan.productId}`} state={{ from: "recommendations" }}
                          className="inline-flex items-center gap-1 rounded-full bg-abhaya-orange px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-abhaya-maroon"
                        >
                          Details <ArrowRight className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}

        {/* Ineligible plans explanation (transparent rule-based output) */}
        {engineResult?.valid && notRecommended.length > 0 && (
          <div className="mt-8 rounded-2xl border border-abhaya-peach/60 bg-white p-6 shadow-sm">
            <h3 className="text-sm font-extrabold text-abhaya-maroon">
              Why other plans were filtered out
            </h3>
            <div className="mt-3 space-y-2">
              {notRecommended.map((item) => (
                <div
                  key={item.productId}
                  className="rounded-xl bg-[#FFF9F2] px-4 py-2.5 text-xs text-abhaya-ink/80"
                >
                  <strong className="text-abhaya-maroon">{item.productName}:</strong>{" "}
                  {(item.reasons || []).join(" ")}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}