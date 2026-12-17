import React, { useState } from "react";
import { ShieldCheck, CheckCircle2 } from "lucide-react";

export default function ClaimsTrustTestPage() {
  const [scenario, setScenario] = useState("");
  const [result, setResult] = useState(null);

  const handleCheck = (e) => {
    e.preventDefault();
    if (!scenario.trim()) return;
    setResult("Eligible for standard claim review — ensure nominee KYC and policy documents are up to date.");
  };

  return (
    <div className="min-h-screen bg-[#FFF8F0] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 rounded-3xl bg-abhaya-maroon p-8 text-white shadow-md">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-abhaya-peach">
            <ShieldCheck className="h-3.5 w-3.5" /> Claims Transparency Check
          </span>
          <h1 className="mt-2 text-3xl font-extrabold">Test a Claim Scenario</h1>
        </div>

        <form onSubmit={handleCheck} className="abhaya-card space-y-4 p-6">
          <textarea
            rows={4}
            value={scenario}
            onChange={(e) => setScenario(e.target.value)}
            placeholder="Describe a claim scenario (e.g., hospitalization, policy maturity, nominee claim)..."
            className="w-full rounded-xl border border-abhaya-peach bg-[#FFF9F2] p-4 text-sm text-abhaya-ink"
          />
          <button type="submit" className="abhaya-btn-primary w-full py-3">
            Run Trust Check
          </button>
        </form>

        {result && (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-abhaya-orange bg-abhaya-cream/70 p-5 text-abhaya-maroon">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-abhaya-orange" />
            <p className="text-sm font-semibold">{result}</p>
          </div>
        )}
      </div>
    </div>
  );
}