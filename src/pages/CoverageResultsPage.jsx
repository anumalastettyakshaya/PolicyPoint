import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  BookOpen,
  BarChart3,
  CheckCircle2,
} from "lucide-react";
import { useJourney } from "../context/JourneyContext";

const STORAGE_KEY = "abhaya_assessment_form";

const formatINR = (val) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(Number(val) || 0));

export default function CoverageResultsPage() {
  const { calculationResult } = useJourney();
  const [mode, setMode] = useState("beginner"); // "beginner" | "experienced"

  const form = useMemo(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  }, []);

  // Safely parse raw string inputs (blank stays 0 only for fallback preview)
  const age = Number(form.age) || 30;
  const dependants = Number(form.dependants) || 0;
  const annualIncome = Number(form.annualIncome) || 0;
  const monthlyExpenses = Number(form.monthlyExpenses) || 0;
  const existingCover = calculationResult?.existingLifeCover ?? (Number(form.existingCover) || 0);
  const outstandingLoans = Number(form.outstandingLoans) || 0;
  const usableSavings = Number(form.usableSavings) || 0;
  const goals = Array.isArray(form.goals) ? form.goals : [];
  const totalGoalsAmount = goals.reduce(
    (sum, g) => sum + (Number(g.estimatedAmount) || 0),
    0
  );

  // Prefer official Member C engine outputs when evaluated
  const remainingYears = Math.max(5, 60 - age);
  const hlvCover = calculationResult?.hlvCover ?? Math.round(annualIncome * Math.min(remainingYears, 15));

  const annualExpenses = monthlyExpenses * 12;
  const expenseProtection = annualExpenses * Math.min(remainingYears, 12);
  const totalNeedsRaw = expenseProtection + outstandingLoans + totalGoalsAmount;
  const needsCover = calculationResult?.needsCover ?? Math.max(0, totalNeedsRaw - usableSavings);

  const requiredCover = calculationResult?.recommendedRequiredCover ?? Math.max(hlvCover, needsCover);
  const protectionGap = calculationResult?.protectionGap ?? Math.max(0, requiredCover - existingCover);

  // Dynamic Percentages (never hardcoded, zero-safe)
  const denom = Math.max(1, requiredCover);
  const existingPct = Math.min(100, Math.round((existingCover / denom) * 100));
  const gapPct = Math.max(0, 100 - existingPct);

  const hlvPctOfMax = Math.min(100, Math.round((hlvCover / denom) * 100));
  const needsPctOfMax = Math.min(100, Math.round((needsCover / denom) * 100));

  const hasData = annualIncome > 0 || monthlyExpenses > 0 || outstandingLoans > 0;

  return (
    <div className="min-h-screen bg-[#FFF8F0] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl">
        {/* Back link */}
        <Link
          to="/assess"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-bold text-abhaya-maroon hover:text-abhaya-orange"
        >
          <ArrowLeft className="h-4 w-4" /> Edit My Details
        </Link>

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

        {!hasData && (
          <div className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900">
            <strong>No financial details entered yet.</strong> Go back to{" "}
            <Link to="/assess" className="font-bold underline">
              Edit My Details
            </Link>{" "}
            and enter your income, expenses, or loans to see live calculations.
          </div>
        )}

        {/* Mode Toggle */}
        <div className="mt-8 mb-6 flex w-fit max-w-full items-center gap-1 rounded-2xl border border-abhaya-peach bg-white p-1.5 shadow-sm">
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

        {mode === "beginner" ? (
          /* ================= BEGINNER VIEW ================= */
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
                    Based on your annual income, family expenses, loans, and goals, your family
                    needs about <strong>{formatINR(requiredCover)}</strong> in life cover. Your
                    existing policies cover <strong>{existingPct}%</strong> ({formatINR(existingCover)}),
                    leaving an additional <strong>{formatINR(protectionGap)}</strong> ({gapPct}%) to
                    protect.
                  </p>
                </div>
              </div>

              {/* Dynamic Progress Bar */}
              <div className="mt-6">
                <div className="mb-2 flex justify-between text-xs font-bold">
                  <span className="text-abhaya-maroon">Existing Cover: {existingPct}%</span>
                  <span className="text-abhaya-orange">Gap Remaining: {gapPct}%</span>
                </div>
                <div className="flex h-5 w-full overflow-hidden rounded-full bg-abhaya-cream">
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
          </div>
        ) : (
          /* ================= EXPERIENCED VIEW ================= */
          <div className="space-y-6">
            {/* Compact Financial Table */}
            <div className="overflow-x-auto rounded-2xl border border-abhaya-peach/60 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-abhaya-maroon text-xs uppercase tracking-wider text-white">
                  <tr>
                    <th className="px-5 py-3.5">Calculation Component</th>
                    <th className="px-5 py-3.5">Formula / Basis</th>
                    <th className="px-5 py-3.5 text-right">Amount (₹)</th>
                    <th className="px-5 py-3.5 text-right">Share (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-abhaya-cream text-abhaya-ink/85">
                  <tr>
                    <td className="px-5 py-3.5 font-bold">Human Life Value (HLV)</td>
                    <td className="px-5 py-3.5 text-xs text-abhaya-ink/65">
                      Income × {Math.min(remainingYears, 15)} earning yrs
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold">{formatINR(hlvCover)}</td>
                    <td className="px-5 py-3.5 text-right">{hlvPctOfMax}%</td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3.5 font-bold">Needs Approach</td>
                    <td className="px-5 py-3.5 text-xs text-abhaya-ink/65">
                      Expenses + Loans + Goals − Savings
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold">{formatINR(needsCover)}</td>
                    <td className="px-5 py-3.5 text-right">{needsPctOfMax}%</td>
                  </tr>
                  <tr className="bg-[#FFF9F2]">
                    <td className="px-5 py-3.5 font-extrabold text-abhaya-maroon">
                      Target Required Cover
                    </td>
                    <td className="px-5 py-3.5 text-xs text-abhaya-ink/65">max(HLV, Needs)</td>
                    <td className="px-5 py-3.5 text-right font-extrabold text-abhaya-maroon">
                      {formatINR(requiredCover)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold">100%</td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3.5 font-bold">Existing Life Cover</td>
                    <td className="px-5 py-3.5 text-xs text-abhaya-ink/65">Declared active policies</td>
                    <td className="px-5 py-3.5 text-right font-semibold text-emerald-700">
                      {formatINR(existingCover)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-emerald-700">
                      {existingPct}%
                    </td>
                  </tr>
                  <tr className="bg-abhaya-cream/50 font-extrabold text-abhaya-orange">
                    <td className="px-5 py-3.5">Net Protection Gap</td>
                    <td className="px-5 py-3.5 text-xs text-abhaya-maroon/70">
                      Target − Existing (floored at 0)
                    </td>
                    <td className="px-5 py-3.5 text-right">{formatINR(protectionGap)}</td>
                    <td className="px-5 py-3.5 text-right">{gapPct}%</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Needs Breakdown Grid */}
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
      </div>
    </div>
  );
}