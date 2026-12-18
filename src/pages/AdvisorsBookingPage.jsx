import React, { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient";
import { Calendar, CheckCircle2, Mail, UserCheck, Clock, Star } from "lucide-react";

function makeBookingId(email) {
  const cleanPrefix =
    (email || "guest")
      .split("@")[0]
      .replace(/[^a-zA-Z0-9]/g, "")
      .toUpperCase()
      .slice(0, 10) || "USER";
  const shortCode = Math.floor(1000 + Math.random() * 9000);
  return `ABH-${cleanPrefix}-${shortCode}`;
}

function formatList(val, fallback = "") {
  if (!val) return fallback;
  if (Array.isArray(val)) return val.filter(Boolean).join(", ") || fallback;
  return String(val)
    .replace(/^\{|\}$/g, "")
    .replace(/"/g, "")
    .replace(/,/g, ", ")
    .replace(/\s+/g, " ")
    .trim() || fallback;
}

function formatSlotLabel(slot) {
  if (!slot?.slot_start) return "Consultation Slot";

  const start = new Date(slot.slot_start);
  const end = slot.slot_end ? new Date(slot.slot_end) : null;

  if (Number.isNaN(start.getTime())) return String(slot.slot_start);

  const datePart = start.toLocaleDateString("en-IN", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  const startTime = start.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  const endTime =
    end && !Number.isNaN(end.getTime())
      ? end.toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        })
      : "";

  return endTime ? `${datePart} • ${startTime} – ${endTime}` : `${datePart} • ${startTime}`;
}

export default function AdvisorsBookingPage() {
  const [advisors, setAdvisors] = useState([]);
  const [slotsByAdvisor, setSlotsByAdvisor] = useState({});
  const [selectedSlot, setSelectedSlot] = useState({});
  const [booking, setBooking] = useState(null);
  const [bookingBusy, setBookingBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const storedUser = (() => {
    try {
      return JSON.parse(sessionStorage.getItem("abhaya_user")) || {};
    } catch {
      return {};
    }
  })();

  const userEmail = storedUser.email || "guest@abhayabima.in";

  async function loadAdvisors() {
    setLoading(true);
    setErrorMsg("");

    const { data: advData, error: advErr } = await supabase
      .from("advisors")
      .select(
        "advisor_id, advisor_name, languages, specialisations, consultation_modes, years_experience, rating, review_count, working_days, shift_start, shift_end, lunch_break, email"
      );

    if (advErr) {
      setErrorMsg(advErr.message || "Failed to load advisors.");
      setLoading(false);
      return;
    }

    const { data: slotData, error: slotErr } = await supabase
      .from("advisor_slots")
      .select("slot_id, advisor_id, slot_start, slot_end, status, locked_at, is_booked, booking_ref")
      .order("slot_start", { ascending: true })
      .limit(300);

    if (slotErr) {
      setErrorMsg(slotErr.message || "Failed to load advisor slots.");
    }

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

  useEffect(() => {
    loadAdvisors();
  }, []);

  const handleBook = async (advisor) => {
    const advId = advisor.advisor_id;
    const slotId = selectedSlot[advId];
    const slot = (slotsByAdvisor[advId] || []).find((s) => s.slot_id === slotId);
    if (!slot) return;

    setBookingBusy(true);
    setErrorMsg("");

    const bookingRef = makeBookingId(userEmail);

    const { error: updateErr } = await supabase
      .from("advisor_slots")
      .update({
        status: "booked",
        is_booked: true,
        booking_ref: bookingRef,
        locked_at: new Date().toISOString(),
      })
      .eq("slot_id", slotId)
      .eq("is_booked", false);

    if (updateErr) {
      setErrorMsg(
        `Could not save booking to database (${updateErr.message}). Check that Supabase RLS allows UPDATE on advisor_slots.`
      );
      setBookingBusy(false);
      return;
    }

    setSlotsByAdvisor((prev) => ({
      ...prev,
      [advId]: (prev[advId] || []).map((s) =>
        s.slot_id === slotId
          ? { ...s, status: "booked", is_booked: true, booking_ref: bookingRef }
          : s
      ),
    }));

    setSelectedSlot((prev) => ({ ...prev, [advId]: null }));
    setBooking({
      advisorName: advisor.advisor_name || `Advisor ${advId}`,
      email: advisor.email || "support@abhayabima.in",
      userEmail,
      time: formatSlotLabel(slot),
      ref: bookingRef,
    });
    setBookingBusy(false);
  };

  return (
    <div className="min-h-screen bg-[#FFF8F0] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 rounded-3xl bg-abhaya-maroon p-8 text-white shadow-md">
          <h1 className="text-3xl font-extrabold">Advisor Booking</h1>
          <p className="mt-1 text-sm text-abhaya-cream/90">
            Choose a specialist and pick an available date &amp; time slot. Booked slots update live for everyone.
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
                  Time: <strong>{booking.time}</strong> • Booking ID:{" "}
                  <strong className="rounded bg-white px-2 py-0.5 text-abhaya-orange">
                    {booking.ref}
                  </strong>
                </p>
                <p className="mt-1 text-xs text-abhaya-ink/75">
                  Reserved for: <strong>{booking.userEmail}</strong>
                </p>
                <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-bold text-abhaya-maroon shadow-sm">
                  <Mail className="h-4 w-4 text-abhaya-orange" />
                  Contact Advisor: {booking.email}
                </p>
              </div>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
            {errorMsg}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-abhaya-peach/60 bg-white p-12 text-center text-sm text-abhaya-ink/70">
            Loading advisors and slots from Supabase...
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {advisors.map((adv) => {
              const advId = adv.advisor_id;
              const slots = slotsByAdvisor[advId] || [];
              const specs = formatList(adv.specialisations, "Life Insurance Specialist");
              const langs = formatList(adv.languages, "English");
              const modes = formatList(adv.consultation_modes);

              return (
                <div key={advId} className="abhaya-card flex flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <UserCheck className="h-7 w-7 shrink-0 text-abhaya-orange" />
                      <h2 className="text-xl font-extrabold text-abhaya-maroon">
                        {adv.advisor_name || `Advisor ${advId}`}
                      </h2>
                    </div>

                    {/* Specialisations right below the advisor name */}
                    <p className="mt-2 text-sm font-bold text-abhaya-orange">
                      {specs}
                    </p>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-abhaya-ink/70">
                      {adv.years_experience > 0 && (
                        <span>{adv.years_experience} yrs exp</span>
                      )}
                      {adv.rating > 0 && (
                        <span className="inline-flex items-center gap-1 font-bold text-abhaya-maroon">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {adv.rating} ({adv.review_count || 0})
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-xs text-abhaya-ink/60">
                      Languages: {langs}
                      {modes ? ` • ${modes}` : ""}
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
                            const sId = slot.slot_id;
                            const isBooked =
                              slot.is_booked === true ||
                              String(slot.status || "").toLowerCase() === "booked" ||
                              String(slot.status || "").toLowerCase() === "busy";
                            const isPicked = selectedSlot[advId] === sId;
                            const label = formatSlotLabel(slot);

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
                                    ? "cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400"
                                    : isPicked
                                    ? "border-abhaya-maroon bg-abhaya-maroon text-white"
                                    : "border-abhaya-peach bg-[#FFF9F2] text-abhaya-maroon hover:border-abhaya-orange"
                                }`}
                              >
                                <span className={`truncate pr-2 ${isBooked ? "line-through" : ""}`}>
                                  {label}
                                </span>
                                <span className="shrink-0 uppercase">
                                  {isBooked
                                    ? slot.booking_ref
                                      ? `Booked (${slot.booking_ref})`
                                      : "Busy"
                                    : isPicked
                                    ? "Selected"
                                    : "Open"}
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
                    disabled={!selectedSlot[advId] || bookingBusy}
                    onClick={() => handleBook(adv)}
                    className="abhaya-btn-primary mt-6 inline-flex w-full items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Calendar className="h-4 w-4" />{" "}
                    {bookingBusy ? "Booking..." : "Book Selected Slot"}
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