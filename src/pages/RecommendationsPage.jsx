import React, { useState } from "react";
import { Link } from "react-router-dom";
import JourneyStepper from "../components/layout/JourneyStepper";
import { CheckCircle2, ArrowRight, Sparkles } from "lucide-react";

const SAMPLE_PLANS = [
  { id: "term-shield", name: "Abhaya Term Shield", category: "Term", cover: "₹1.5 Cr", premium: "₹1,150/mo", fit: "96% Match" },
  { id: "family-whole", name: "Abhaya Whole Life Plus", category: "Whole Life", cover: "₹1 Cr", premium: "₹3,400/mo", fit: "88% Match" },
  { id: "goal-endow", name: "Abhaya Future Endowment", category: "Endowment", cover: "₹50 L", premium: "₹4,200/mo", fit: "81% Match" },
];

export default function RecommendationsPage() {
  const [mode, setMode] = useState("beginner");

  return (
    <div className="min-h-screen bg-[#FFF8F0] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <JourneyStepper currentStep={3} />

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-abhaya-maroon">Your Suggested Plans</h1>
            <p className="text-sm text-abhaya-ink/70">Matched to your profile, tenure, and budget.</p>
          </div>
          <div className="flex rounded-full border border-abhaya-peach bg-white p-1">
            {["beginner", "experienced"].map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`rounded-full px-4 py-1.5 text-xs font-bold capitalize transition ${
                  mode === m ? "bg-abhaya-maroon text-white" : "text-abhaya-maroon"
                }`}
              >
                {m} View
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {SAMPLE_PLANS.map((plan) => (
            <div key={plan.id} className="abhaya-card flex flex-col justify-between p-6">
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <span className="abhaya-badge">{plan.category}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-abhaya-orange px-2.5 py-0.5 text-xs font-bold text-white">
                    <Sparkles className="h-3 w-3" /> {plan.fit}
                  </span>
                </div>
                <h2 className="text-xl font-extrabold text-abhaya-maroon">{plan.name}</h2>
                <div className="mt-4 space-y-2 text-sm text-abhaya-ink/80">
                  <p className="flex items-center justify-between">
                    <span>Base Cover</span>
                    <strong className="text-abhaya-maroon">{plan.cover}</strong>
                  </p>
                  <p className="flex items-center justify-between">
                    <span>Est. Premium</span>
                    <strong className="text-abhaya-orange">{plan.premium}</strong>
                  </p>
                </div>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-abhaya-ink/65">
                  <CheckCircle2 className="h-4 w-4 text-abhaya-orange" />
                  {mode === "beginner"
                    ? "Simple pure protection for family income replacement."
                    : "Level premium, high CSR eligible, optional waiver rider."}
                </p>
              </div>
              <Link
                to={`/plans/${plan.id}`}
                className="abhaya-btn-primary mt-6 inline-flex w-full items-center justify-center gap-2"
              >
                Customize & Quote <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}