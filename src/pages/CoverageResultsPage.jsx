import React, { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  BookOpen,
  BarChart3,
  CheckCircle2,
  HeartHandshake,
  Home,
  GraduationCap,
  PiggyBank,
} from "lucide-react";
import { evaluateWeb } from "../engine/webAdapter";
import { assumptionDefaults } from "../engine/data";
import { useTranslation } from "react-i18next";

const STORAGE_KEY = "abhaya_assessment_form";
const ASSUMPTION_FIELDS = [
  {
    key: "general_inflation_pct_pa",
    label: "generalInflation",
    hint: "generalInflationHint",
    min: 0,
    max: 20,
    step: 0.1,
    unit: "%",
  },
  {
    key: "education_inflation_pct_pa",
    label: "educationInflation",
    hint: "educationInflationHint",
    min: 0,
    max: 30,
    step: 0.1,
    unit: "%",
  },
  {
    key: "post_tax_return_on_payout_pct_pa",
    label: "discountRate",
    hint: "discountRateHint",
    min: 0,
    max: 15,
    step: 0.1,
    unit: "%",
  },
  {
    key: "retirement_age",
    label: "retirementAge",
    hint: "retirementAgeHint",
    min: 18,
    max: 100,
    step: 1,
    unit: "years",
    integer: true,
  },
  {
    key: "default_income_growth_pct_pa",
    label: "incomeGrowth",
    hint: "incomeGrowthHint",
    min: 0,
    max: 20,
    step: 0.1,
    unit: "%",
  },
  {
    key: "self_consumption_share_of_income_pct",
    label: "selfSpendShare",
    hint: "selfSpendShareHint",
    min: 0,
    max: 100,
    step: 1,
    unit: "%",
  },
  {
    key: "emergency_fund_months",
    label: "emergencyMonths",
    hint: "emergencyMonthsHint",
    min: 0,
    max: 60,
    step: 1,
    unit: "months",
    integer: true,
  },
];

const formatINR = (val) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(Number(val) || 0));

export default function CoverageResultsPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [mode, setMode] = useState("beginner"); // "beginner" | "experienced"
  const [assumptions, setAssumptions] = useState(() =>
    Object.fromEntries(
      ASSUMPTION_FIELDS.map(({ key }) => [key, assumptionDefaults[key]]),
    ),
  );

  const form = useMemo(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  }, []);

  const invalidAssumptions = ASSUMPTION_FIELDS.filter(({ key, min, max, integer }) => {
    const value = Number(assumptions[key]);
    return (
      assumptions[key] === "" ||
      !Number.isFinite(value) ||
      value < min ||
      value > max ||
      (integer && !Number.isInteger(value))
    );
  });
  const assumptionsValid = invalidAssumptions.length === 0;
  const evaluation = useMemo(
    () => (assumptionsValid ? evaluateWeb(form, { assumptions }) : null),
    [form, assumptions, assumptionsValid],
  );
  const calculation = evaluation?.valid ? evaluation.calculation : null;

  const age = Number(form.age) || 0;
  const dependants = Number(form.dependants ?? form.dependantsCount) || 0;
  const existingCover = calculation?.existingLifeCover ?? 0;
  const needsBreakdown = calculation?.needsBreakdown ?? [];
  const amountFor = (key) => needsBreakdown.find((item) => item.key === key)?.amount ?? 0;
  const expenseProtection = amountFor("living_expenses");
  const outstandingLoans = amountFor("liabilities");
  const totalGoalsAmount = amountFor("goals");
  const usableSavings = calculation?.usableAssets ?? 0;
  const hlvCover = calculation?.hlvCover ?? 0;
  const needsCover = calculation?.needsCover ?? 0;
  const requiredCover = calculation?.recommendedRequiredCover ?? 0;
  const protectionGap = calculation?.protectionGap ?? 0;

  // Dynamic Percentages (never hardcoded, zero-safe)
  const denom = Math.max(1, requiredCover);
  const existingPct = Math.min(100, Math.round((existingCover / denom) * 100));
  const gapPct = Math.max(0, 100 - existingPct);

  const hlvPctOfMax = Math.min(100, Math.round((hlvCover / denom) * 100));
  const needsPctOfMax = Math.min(100, Math.round((needsCover / denom) * 100));

  const needsDenom = Math.max(
    1,
    expenseProtection + outstandingLoans + totalGoalsAmount,
  );
  const expPct = Math.round((expenseProtection / needsDenom) * 100);
  const loanPct = Math.round((outstandingLoans / needsDenom) * 100);
  const goalPct = Math.round((totalGoalsAmount / needsDenom) * 100);
  const savingsPct = Math.min(100, Math.round((usableSavings / needsDenom) * 100));
  const hasCalculation = Boolean(calculation);

  return (
    <div className="min-h-screen bg-[#FFF8F0] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl">
        {/* Back link */}
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-bold text-abhaya-maroon hover:text-abhaya-orange"
        >
          <ArrowLeft className="h-4 w-4" /> Edit My Details
        </button>

        {/* Banner */}
        <div className="rounded-3xl bg-abhaya-maroon p-5 text-white shadow-md sm:p-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-abhaya-peach">
            <ShieldCheck className="h-3.5 w-3.5" /> Coverage Analysis
          </span>
          <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
            Your Personalized Life Insurance Requirement
          </h1>
          <p className="mt-1 text-sm text-abhaya-cream/90">
            Calculated live from the financial profile and life goals you entered.
          </p>
        </div>

        <details className="mt-6 rounded-2xl border border-abhaya-peach/60 bg-white p-5 shadow-sm">
          <summary className="cursor-pointer text-base font-extrabold text-abhaya-maroon">
            {t("coverage.assumptions.title")}
          </summary>
          <p className="mt-2 text-xs text-abhaya-ink/70">
            {t("coverage.assumptions.description")}
          </p>
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={() =>
                setAssumptions(
                  Object.fromEntries(
                    ASSUMPTION_FIELDS.map(({ key }) => [
                      key,
                      assumptionDefaults[key],
                    ]),
                  ),
                )
              }
              className="rounded-full border border-abhaya-maroon px-4 py-2 text-xs font-bold text-abhaya-maroon hover:bg-abhaya-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-abhaya-maroon"
            >
              {t("coverage.assumptions.reset")}
            </button>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {ASSUMPTION_FIELDS.map((field) => {
              const inputId = `assumption-${field.key}`;
              const hasError = invalidAssumptions.some(
                (invalid) => invalid.key === field.key,
              );
              return (
                <div key={field.key}>
                  <label
                    htmlFor={inputId}
                    className="block text-sm font-bold text-abhaya-maroon"
                  >
                    {t(`coverage.assumptions.fields.${field.label}`)}
                  </label>
                  <input
                    id={inputId}
                    type="number"
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    value={assumptions[field.key]}
                    onChange={(event) => {
                      const raw = event.target.value;
                      setAssumptions((previous) => ({
                        ...previous,
                        [field.key]: raw === "" ? "" : Number(raw),
                      }));
                    }}
                    aria-label={t(`coverage.assumptions.fields.${field.label}`)}
                    aria-describedby={`${inputId}-default ${inputId}-hint${hasError ? ` ${inputId}-error` : ""}`}
                    aria-invalid={hasError}
                    className="mt-1 w-full rounded-xl border border-abhaya-peach bg-[#FFF9F2] px-3 py-2 text-sm text-abhaya-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-abhaya-maroon"
                  />
                  <p
                    id={`${inputId}-default`}
                    className="mt-1 text-[11px] text-abhaya-ink/65"
                  >
                    {t("coverage.assumptions.defaultValue", {
                      value: assumptionDefaults[field.key],
                      unit: field.unit,
                    })}
                  </p>
                  <p
                    id={`${inputId}-hint`}
                    className="text-[11px] text-abhaya-ink/65"
                  >
                    {t(`coverage.assumptions.fields.${field.hint}`)}
                  </p>
                  {hasError && (
                    <p
                      id={`${inputId}-error`}
                      role="alert"
                      className="mt-1 text-xs font-semibold text-red-700"
                    >
                      {t("coverage.assumptions.rangeError", {
                        min: field.min,
                        max: field.max,
                        unit: field.unit,
                      })}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </details>

        {!assumptionsValid && (
          <div
            role="alert"
            className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700"
          >
            {t("coverage.assumptions.invalidMessage")}
          </div>
        )}
        {assumptionsValid && !hasCalculation && (
          <div className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900">
            <strong>{t("coverage.assumptions.profileIncomplete")}</strong>{" "}
            <Link to="/assess" className="font-bold underline">
              {t("coverage.assumptions.editDetails")}
            </Link>
          </div>
        )}

        {hasCalculation && (
          <>
        {/* Mode Toggle */}
        <div className="mt-8 mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex w-fit max-w-full items-center gap-1 rounded-2xl border border-abhaya-peach bg-white p-1.5 shadow-sm">
            <button
              type="button"
              onClick={() => setMode("beginner")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition sm:rounded-full sm:px-5 ${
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
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition sm:rounded-full sm:px-5 ${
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
              ? "Guided explanations & visuals"
              : "Compact numbers & formulas"}
          </p>
        </div>

        {mode === "beginner" ? (
          /* ================= BEGINNER VIEW (Visual & Explained) ================= */
          <div className="space-y-6">
            {/* Simple Story Card */}
            <div className="rounded-3xl border border-abhaya-peach/60 bg-white p-8 shadow-sm">
              <div className="flex items-start gap-3">
                {protectionGap > 0 ? (
                  <AlertTriangle className="mt-1 h-7 w-7 shrink-0 text-abhaya-orange" />
                ) : (
                  <CheckCircle2 className="mt-1 h-7 w-7 shrink-0 text-emerald-600" />
                )}
                <div>
                  <h2 className="text-xl font-extrabold text-abhaya-maroon">
                    {protectionGap > 0
                      ? `You currently have a ${gapPct}% protection gap`
                      : "Great news! Your existing cover meets your target"}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-abhaya-ink/80">
                    In simple terms, if something unexpected happened to you today, your family
                    would need about <strong>{formatINR(requiredCover)}</strong> to keep living
                    comfortably, pay off loans, and achieve future goals. Your current policies
                    cover <strong>{existingPct}%</strong> ({formatINR(existingCover)}), leaving an
                    extra <strong>{formatINR(protectionGap)}</strong> ({gapPct}%) to protect.
                  </p>
                </div>
              </div>

              {/* Dynamic Progress Bar */}
              <div className="mt-6">
                <div className="mb-2 flex justify-between text-xs font-bold">
                  <span className="text-abhaya-maroon">Already Protected: {existingPct}%</span>
                  <span className="text-abhaya-orange">Gap Remaining: {gapPct}%</span>
                </div>
                <div className="flex h-6 w-full overflow-hidden rounded-full bg-abhaya-cream shadow-inner">
                  <div
                    className="h-full bg-abhaya-maroon transition-all duration-500"
                    style={{ width: `${existingPct}%` }}
                  />
                  <div
                    className="h-full bg-abhaya-orange transition-all duration-500"
                    style={{ width: `${gapPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* 3 Simple Summary Cards */}
            <div className="grid gap-5 sm:grid-cols-3">
              <div className="rounded-2xl border border-abhaya-peach/60 bg-white p-6 shadow-sm">
                <p className="text-xs font-bold uppercase text-abhaya-ink/60">Recommended Cover</p>
                <p className="mt-2 text-2xl font-extrabold text-abhaya-maroon">
                  {formatINR(requiredCover)}
                </p>
                <p className="mt-1 text-xs text-abhaya-ink/65">
                  Total safety net for {dependants} dependant{dependants === 1 ? "" : "s"}.
                </p>
              </div>
              <div className="rounded-2xl border border-abhaya-peach/60 bg-white p-6 shadow-sm">
                <p className="text-xs font-bold uppercase text-abhaya-ink/60">What You Have Now</p>
                <p className="mt-2 text-2xl font-extrabold text-emerald-700">
                  {formatINR(existingCover)}
                </p>
                <p className="mt-1 text-xs text-abhaya-ink/65">
                  Covers {existingPct}% of your family&apos;s need.
                </p>
              </div>
              <div className="rounded-2xl border-2 border-abhaya-orange bg-[#FFF9F2] p-6 shadow-sm">
                <p className="text-xs font-bold uppercase text-abhaya-orange">Extra Cover Needed</p>
                <p className="mt-2 text-2xl font-extrabold text-abhaya-orange">
                  {formatINR(protectionGap)}
                </p>
                <p className="mt-1 text-xs text-abhaya-ink/70">
                  Remaining {gapPct}% gap to close.
                </p>
              </div>
            </div>

            {/* Visual "Where Your Number Comes From" Chart */}
            <div className="rounded-3xl border border-abhaya-peach/60 bg-white p-8 shadow-sm">
              <h3 className="text-base font-extrabold text-abhaya-maroon">
                Where does this number come from?
              </h3>
              <p className="mt-1 text-xs text-abhaya-ink/65">
                A simple visual breakdown of what your cover protects (minus your usable savings).
              </p>

              <div className="mt-6 space-y-4">
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs font-bold">
                    <span className="inline-flex items-center gap-1.5 text-abhaya-maroon">
                      <HeartHandshake className="h-4 w-4 text-abhaya-orange" /> Family Living Expenses
                    </span>
                    <span>{formatINR(expenseProtection)}</span>
                  </div>
                  <div className="h-3.5 w-full overflow-hidden rounded-full bg-abhaya-cream">
                    <div
                      className="h-full rounded-full bg-abhaya-maroon transition-all duration-500"
                      style={{ width: `${Math.min(100, expPct)}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-xs font-bold">
                    <span className="inline-flex items-center gap-1.5 text-abhaya-maroon">
                      <Home className="h-4 w-4 text-abhaya-orange" /> Loans to Pay Off
                    </span>
                    <span>{formatINR(outstandingLoans)}</span>
                  </div>
                  <div className="h-3.5 w-full overflow-hidden rounded-full bg-abhaya-cream">
                    <div
                      className="h-full rounded-full bg-abhaya-orange transition-all duration-500"
                      style={{ width: `${Math.min(100, loanPct)}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-xs font-bold">
                    <span className="inline-flex items-center gap-1.5 text-abhaya-maroon">
                      <GraduationCap className="h-4 w-4 text-abhaya-orange" /> Future Life Goals
                    </span>
                    <span>{formatINR(totalGoalsAmount)}</span>
                  </div>
                  <div className="h-3.5 w-full overflow-hidden rounded-full bg-abhaya-cream">
                    <div
                      className="h-full rounded-full bg-amber-500 transition-all duration-500"
                      style={{ width: `${Math.min(100, goalPct)}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-xs font-bold">
                    <span className="inline-flex items-center gap-1.5 text-emerald-700">
                      <PiggyBank className="h-4 w-4" /> Minus Usable Savings
                    </span>
                    <span className="text-emerald-700">− {formatINR(usableSavings)}</span>
                  </div>
                  <div className="h-3.5 w-full overflow-hidden rounded-full bg-emerald-50">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                      style={{ width: `${Math.min(100, savingsPct)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* ================= EXPERIENCED VIEW (Crisp & Direct) ================= */
          <div className="space-y-6">
            {/* Compact Financial Table */}
            <div className="overflow-x-auto rounded-2xl border border-abhaya-peach/60 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-abhaya-maroon text-xs uppercase tracking-wider text-white">
                  <tr>
                    <th className="px-5 py-3.5">Component</th>
                    <th className="px-5 py-3.5">Basis</th>
                    <th className="px-5 py-3.5 text-right">Amount (₹)</th>
                    <th className="px-5 py-3.5 text-right">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-abhaya-cream text-abhaya-ink/85">
                  <tr>
                    <td className="px-5 py-3.5 font-bold">Human Life Value (HLV)</td>
                    <td className="px-5 py-3.5 text-xs text-abhaya-ink/65">
                      {evaluation.calculation.explanations?.hlv?.[1]}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold">{formatINR(hlvCover)}</td>
                    <td className="px-5 py-3 text-right font-mono text-xs">{hlvPctOfMax}%</td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-bold">Needs Approach</td>
                    <td className="px-5 py-3 text-xs text-abhaya-ink/65">
                      Expenses + Loans + Goals − Savings
                    </td>
                    <td className="px-5 py-3 text-right font-semibold">{formatINR(needsCover)}</td>
                    <td className="px-5 py-3 text-right font-mono text-xs">{needsPctOfMax}%</td>
                  </tr>
                  <tr className="bg-[#FFF9F2]">
                    <td className="px-5 py-3 font-extrabold text-abhaya-maroon">
                      Target Required Cover
                    </td>
                    <td className="px-5 py-3 text-xs text-abhaya-ink/65">max(HLV, Needs)</td>
                    <td className="px-5 py-3 text-right font-extrabold text-abhaya-maroon">
                      {formatINR(requiredCover)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs font-bold">100%</td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-bold">Existing Life Cover</td>
                    <td className="px-5 py-3 text-xs text-abhaya-ink/65">Active policies</td>
                    <td className="px-5 py-3 text-right font-semibold text-emerald-700">
                      {formatINR(existingCover)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs font-bold text-emerald-700">
                      {existingPct}%
                    </td>
                  </tr>
                  <tr className="bg-abhaya-cream/50 font-extrabold text-abhaya-orange">
                    <td className="px-5 py-3">Net Protection Gap</td>
                    <td className="px-5 py-3 text-xs text-abhaya-maroon/70">
                      Target − Existing
                    </td>
                    <td className="px-5 py-3 text-right">{formatINR(protectionGap)}</td>
                    <td className="px-5 py-3 text-right font-mono text-xs">{gapPct}%</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Compact Needs Line-Items */}
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="rounded-xl border border-abhaya-peach/50 bg-white p-4">
                <p className="text-[11px] font-bold uppercase text-abhaya-ink/55">Living Expenses</p>
                <p className="mt-1 text-base font-extrabold text-abhaya-maroon">
                  {formatINR(expenseProtection)}
                </p>
              </div>
              <div className="rounded-xl border border-abhaya-peach/50 bg-white p-4">
                <p className="text-[11px] font-bold uppercase text-abhaya-ink/55">Outstanding Loans</p>
                <p className="mt-1 text-base font-extrabold text-abhaya-maroon">
                  {formatINR(outstandingLoans)}
                </p>
              </div>
              <div className="rounded-xl border border-abhaya-peach/50 bg-white p-4">
                <p className="text-[11px] font-bold uppercase text-abhaya-ink/55">Future Life Goals</p>
                <p className="mt-1 text-base font-extrabold text-abhaya-maroon">
                  {formatINR(totalGoalsAmount)}
                </p>
              </div>
              <div className="rounded-xl border border-abhaya-peach/50 bg-white p-4">
                <p className="text-[11px] font-bold uppercase text-abhaya-ink/55">Usable Savings</p>
                <p className="mt-1 text-base font-extrabold text-emerald-700">
                  − {formatINR(usableSavings)}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Next Step CTA */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-abhaya-cream/60 p-6">
          <div>
            <p className="text-sm font-extrabold text-abhaya-maroon">
              Ready to see plans matched to your profile?
            </p>
            <p className="text-xs text-abhaya-ink/70">
              View official plans ranked for your age, budget, and coverage gap.
            </p>
          </div>
          <Link
            to="/recommendations"
            className="abhaya-btn-primary inline-flex items-center gap-2 px-8 py-3.5"
          >
            Suggested Plans <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
          </>
        )}
      </div>
    </div>
  );
}