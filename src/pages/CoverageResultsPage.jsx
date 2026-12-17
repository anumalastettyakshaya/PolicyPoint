import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import JourneyStepper from "../components/layout/JourneyStepper";
import { ArrowRight, ShieldAlert, ShieldCheck, Wallet } from "lucide-react";

const formatINR = (n) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n || 0);

export default function CoverageResultsPage() {
  const assessment = useMemo(() => {
    try {
      return JSON.parse(sessionStorage.getItem("abhaya_assessment")) || {
        annualIncome: 1200000,
        outstandingLoans: 3500000,
        existingLifeCover: 2500000,
        usableSavings: 800000,
        goals: [{ targetAmount: 1500000 }],
      };
    } catch {
      return {};
    }
  }, []);

  const goalsTotal = (assessment.goals || []).reduce((s, g) => s + (Number(g.targetAmount) || 0), 0);
  const hlv = (assessment.annualIncome || 0) * 15;
  const needsBased =
    (assessment.annualIncome || 0) * 10 +
    (assessment.outstandingLoans || 0) +
    goalsTotal -
    (assessment.usableSavings || 0);
  const recommendedCover = Math.max(hlv, needsBased, 0);
  const protectionGap = Math.max(recommendedCover - (assessment.existingLifeCover || 0), 0);

  return (
    <div className="min-h-screen bg-[#FFF8F0] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <JourneyStepper currentStep={2} />

        <div className="mb-8 rounded-3xl bg-abhaya-maroon p-8 text-white shadow-md">
          <h1 className="text-3xl font-extrabold">Your Coverage Analysis</h1>
          <p className="mt-1 text-sm text-abhaya-cream/90">
            Comparing Human Life Value (HLV) and Needs-Based Protection Gap.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="abhaya-card p-6">
            <Wallet className="mb-3 h-7 w-7 text-abhaya-orange" />
            <p className="text-xs font-bold uppercase text-abhaya-ink/60">Human Life Value (HLV)</p>
            <p className="mt-1 text-2xl font-extrabold text-abhaya-maroon">{formatINR(hlv)}</p>
          </div>
          <div className="abhaya-card p-6">
            <ShieldCheck className="mb-3 h-7 w-7 text-abhaya-orange" />
            <p className="text-xs font-bold uppercase text-abhaya-ink/60">Needs Approach Cover</p>
            <p className="mt-1 text-2xl font-extrabold text-abhaya-maroon">{formatINR(needsBased)}</p>
          </div>
          <div className="rounded-2xl border-2 border-abhaya-orange bg-abhaya-cream/60 p-6 shadow-sm">
            <ShieldAlert className="mb-3 h-7 w-7 text-abhaya-maroon" />
            <p className="text-xs font-bold uppercase text-abhaya-maroon">Your Protection Gap</p>
            <p className="mt-1 text-2xl font-extrabold text-abhaya-orange">{formatINR(protectionGap)}</p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-abhaya-peach bg-white p-6">
          <div>
            <p className="text-base font-extrabold text-abhaya-maroon">
              Recommended Total Cover: {formatINR(recommendedCover)}
            </p>
            <p className="text-sm text-abhaya-ink/70">
              Existing Cover: {formatINR(assessment.existingLifeCover)} • Loans:{" "}
              {formatINR(assessment.outstandingLoans)}
            </p>
          </div>
          <Link to="/recommendations" className="abhaya-btn-primary inline-flex items-center gap-2 px-7 py-3">
            See Personalized Plans <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}