import React, { useState } from "react";
import { TrendingUp } from "lucide-react";

const EVENTS = [
  { id: "marriage", label: "Getting Married", boost: 25 },
  { id: "child", label: "Having a Child", boost: 50 },
  { id: "home", label: "Buying a Home", boost: 75 },
];

export default function LifeEventsSimulatorPage() {
  const [selected, setSelected] = useState("marriage");
  const active = EVENTS.find((e) => e.id === selected);

  return (
    <div className="min-h-screen bg-[#FFF8F0] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 rounded-3xl bg-abhaya-orange p-8 text-white shadow-md">
          <h1 className="text-3xl font-extrabold">Life Events Simulator</h1>
          <p className="mt-1 text-sm text-white/90">
            Preview how major milestones change your recommended life cover.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {EVENTS.map((ev) => (
            <button
              key={ev.id}
              onClick={() => setSelected(ev.id)}
              className={`rounded-2xl border p-5 text-left font-bold transition ${
                selected === ev.id
                  ? "border-abhaya-maroon bg-abhaya-maroon text-white shadow"
                  : "border-abhaya-peach bg-white text-abhaya-maroon hover:bg-abhaya-cream/50"
              }`}
            >
              {ev.label}
            </button>
          ))}
        </div>

        <div className="abhaya-card mt-6 p-8 text-center">
          <TrendingUp className="mx-auto mb-3 h-8 w-8 text-abhaya-orange" />
          <p className="text-sm font-bold uppercase text-abhaya-ink/60">Suggested Cover Increase</p>
          <p className="mt-1 text-4xl font-extrabold text-abhaya-maroon">+₹{active.boost} Lakhs</p>
        </div>
      </div>
    </div>
  );
}