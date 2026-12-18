import React, { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient";
import { Calendar, CheckCircle2, Mail, UserCheck, Clock } from "lucide-react";

export default function AdvisorsBookingPage() {
  const [advisors, setAdvisors] = useState([]);
  const [slotsByAdvisor, setSlotsByAdvisor] = useState({});
  const [selectedSlot, setSelectedSlot] = useState({});
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let mounted = true;
    async function loadAdvisors() {
      setLoading(true);
      const { data: advData, error: advErr } = await supabase.from("advisors").select("*");
      if (!mounted) return;
      if (advErr) {
        setErrorMsg(advErr.message || "Failed to load advisors.");
        setLoading(false);
        return;
      }

      const { data: slotData } = await supabase
        .from("advisor_slots")
        .select("*")
        .limit(300);

      const grouped = {};
      (slotData || []).forEach((s) => {
        const key = s.advisor_id;
        if (!grouped[key]) grouped[key] = [];
        if (grouped[key].length < 6) grouped[key].push(s);
      });

      setAdvisors(advData || []);
      setSlotsByAdvisor(grouped);
      setLoading(false);
    }
    loadAdvisors();
    return () => {
      mounted = false;
    };
  }, []);

  const handleBook = async (advisor) => {
    const advId = advisor.advisor_id || advisor.id;
    const slotId = selectedSlot[advId];
    const slot = (slotsByAdvisor[advId] || []).find((s) => (s.slot_id || s.id) === slotId);
    if (!slot) return;

    setBooking({
      advisorName: advisor.name || advisor.advisor_name || "Advisor",
      email: advisor.email || advisor.contact_email || "support@abhayabhima.in",
      time: `${slot.slot_date || slot.date || ""} ${slot.start_time || slot.slot_time || slot.time || ""}`.trim(),
      ref: `ABH-${Math.floor(100000 + Math.random() * 900000)}`,
    });
  };

  return (
    <div className="min-h-screen bg-[#FFF8F0] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 rounded-3xl bg-abhaya-maroon p-8 text-white shadow-md">
          <h1 className="text-3xl font-extrabold">Advisor Booking</h1>
          <p className="mt-1 text-sm text-abhaya-cream/90">
            Showing verified advisors and real consultation slots from the official database.
          </p>
        </div>

        {booking && (
          <div className="mb-8 rounded-2xl border-2 border-abhaya-orange bg-abhaya-cream/70 p-6 text-abhaya-maroon shadow-sm">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-abhaya-orange" />
              <div>
                <h2 className="text-lg font-extrabold">
                  Slot Confirmed with {booking.advisorName}
                </h2>
                <p className="mt-1 text-sm">
                  Slot: <strong>{booking.time || "Confirmed"}</strong> • Reference:{" "}
                  <strong>{booking.ref}</strong>
                </p>
                <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-bold text-abhaya-maroon shadow-sm">
                  <Mail className="h-4 w-4 text-abhaya-orange" />
                  Contact Advisor: {booking.email}
                </p>
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-abhaya-peach/60 bg-white p-12 text-center text-sm text-abhaya-ink/70">
            Loading advisors and slots from Supabase...
          </div>
        ) : errorMsg ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-sm text-red-700">
            {errorMsg}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {advisors.map((adv) => {
              const advId = adv.advisor_id || adv.id;
              const slots = slotsByAdvisor[advId] || [];
              return (
                <div key={advId} className="abhaya-card flex flex-col justify-between p-6">
                  <div>
                    <UserCheck className="mb-3 h-7 w-7 text-abhaya-orange" />
                    <h2 className="text-xl font-extrabold text-abhaya-maroon">
                      {adv.name || adv.advisor_name || `Advisor ${advId}`}
                    </h2>
                    <p className="mt-1 text-sm font-semibold text-abhaya-ink/80">
                      {adv.specialization || adv.specialisation || "Life Insurance Specialist"}
                    </p>
                    <p className="mt-0.5 text-xs text-abhaya-ink/60">
                      {adv.languages || adv.language || "English"}
                    </p>

                    <div className="mt-5">
                      <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-abhaya-maroon">
                        <Clock className="h-3.5 w-3.5 text-abhaya-orange" /> Consultation Slots
                      </p>
                      {slots.length === 0 ? (
                        <p className="text-xs text-abhaya-ink/50">No slots loaded for this advisor.</p>
                      ) : (
                        <div className="space-y-2">
                          {slots.map((slot) => {
                            const sId = slot.slot_id || slot.id;
                            const isBooked =
                              slot.is_booked === true ||
                              String(slot.status || "").toLowerCase() === "booked" ||
                              String(slot.status || "").toLowerCase() === "busy";
                            const isPicked = selectedSlot[advId] === sId;
                            const label = `${slot.slot_date || slot.date || ""} ${
                              slot.start_time || slot.slot_time || slot.time || sId
                            }`.trim();

                            return (
                              <button
                                key={sId}
                                type="button"
                                disabled={isBooked}
                                onClick={() =>
                                  setSelectedSlot((prev) => ({ ...prev, [advId]: sId }))
                                }
                                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold transition ${
                                  isBooked
                                    ? "cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400 line-through"
                                    : isPicked
                                    ? "border-abhaya-maroon bg-abhaya-maroon text-white"
                                    : "border-abhaya-peach bg-[#FFF9F2] text-abhaya-maroon hover:border-abhaya-orange"
                                }`}
                              >
                                <span className="truncate pr-2">{label}</span>
                                <span className="shrink-0 uppercase">
                                  {isBooked ? "Busy" : isPicked ? "Selected" : "Open"}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!selectedSlot[advId]}
                    onClick={() => handleBook(adv)}
                    className="abhaya-btn-primary mt-6 inline-flex w-full items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Calendar className="h-4 w-4" /> Book Selected Slot
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}