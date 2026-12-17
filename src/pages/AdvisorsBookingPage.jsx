import React, { useState } from "react";
import JourneyStepper from "../components/layout/JourneyStepper";
import { Calendar, CheckCircle2, UserCheck } from "lucide-react";

const ADVISORS = [
  { id: "adv-1", name: "Ananya Rao", spec: "Term & Family Protection", lang: "English, Telugu, Hindi" },
  { id: "adv-2", name: "Rohan Mehta", spec: "Retirement & Whole Life", lang: "English, Hindi" },
  { id: "adv-3", name: "Priya Nair", spec: "Child Education & ULIP", lang: "English, Malayalam" },
];

export default function AdvisorsBookingPage() {
  const [selected, setSelected] = useState(null);
  const [bookedRef, setBookedRef] = useState("");

  const handleBook = (advisor) => {
    setSelected(advisor);
    setBookedRef(`ABH-${Math.floor(100000 + Math.random() * 900000)}`);
  };

  return (
    <div className="min-h-screen bg-[#FFF8F0] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <JourneyStepper currentStep={4} />

        <div className="mb-8 rounded-3xl bg-abhaya-maroon p-8 text-white shadow-md">
          <h1 className="text-3xl font-extrabold">Book a Verified Advisor</h1>
          <p className="mt-1 text-sm text-abhaya-cream/90">
            Zero spam. Talk directly with a certified specialist about your shortlist.
          </p>
        </div>

        {bookedRef && (
          <div className="mb-6 flex items-center gap-3 rounded-2xl border border-abhaya-orange bg-abhaya-cream/70 p-5 text-abhaya-maroon">
            <CheckCircle2 className="h-6 w-6 shrink-0 text-abhaya-orange" />
            <div>
              <p className="font-extrabold">Consultation Confirmed with {selected?.name}</p>
              <p className="text-sm">Booking Reference: <strong>{bookedRef}</strong></p>
            </div>
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-3">
          {ADVISORS.map((adv) => (
            <div key={adv.id} className="abhaya-card flex flex-col justify-between p-6">
              <div>
                <UserCheck className="mb-3 h-7 w-7 text-abhaya-orange" />
                <h2 className="text-lg font-extrabold text-abhaya-maroon">{adv.name}</h2>
                <p className="mt-1 text-sm font-semibold text-abhaya-ink/80">{adv.spec}</p>
                <p className="mt-1 text-xs text-abhaya-ink/60">{adv.lang}</p>
              </div>
              <button
                onClick={() => handleBook(adv)}
                className="abhaya-btn-primary mt-5 inline-flex w-full items-center justify-center gap-2"
              >
                <Calendar className="h-4 w-4" /> Book Free Slot
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}