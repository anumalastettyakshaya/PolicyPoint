import React from "react";
import { Check } from "lucide-react";

const STEPS = [
  { id: 1, label: "Profile" },
  { id: 2, label: "Coverage Gap" },
  { id: 3, label: "Suggested Plans" },
  { id: 4, label: "Book Advisor" },
];

export default function JourneyStepper({ currentStep = 1 }) {
  return (
    <div className="mb-8 rounded-2xl border border-abhaya-peach/60 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        {STEPS.map((step, idx) => {
          const isDone = currentStep > step.id;
          const isActive = currentStep === step.id;
          return (
            <React.Fragment key={step.id}>
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${
                    isDone
                      ? "bg-abhaya-orange text-white"
                      : isActive
                      ? "bg-abhaya-maroon text-white ring-4 ring-abhaya-peach/50"
                      : "bg-abhaya-cream text-abhaya-maroon/70"
                  }`}
                >
                  {isDone ? <Check className="h-4 w-4" /> : step.id}
                </div>
                <span
                  className={`hidden text-sm font-bold sm:inline ${
                    isActive
                      ? "text-abhaya-maroon"
                      : isDone
                      ? "text-abhaya-orange"
                      : "text-abhaya-ink/50"
                  }`}
                >
                  {step.label}
                </span>
              </div>
              {idx < STEPS.length - 1 && (
                <div
                  className={`h-1 flex-1 rounded-full ${
                    isDone ? "bg-abhaya-orange" : "bg-abhaya-cream"
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}