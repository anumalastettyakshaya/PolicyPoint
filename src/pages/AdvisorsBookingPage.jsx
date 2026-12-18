import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { useJourney } from "../context/JourneyContext";
import { Calendar, CheckCircle2, Mail, UserCheck, Clock, RefreshCw, XCircle } from "lucide-react";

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

function formatLanguages(lang) {
  if (!lang) return "English";
  if (Array.isArray(lang)) return lang.join(", ");
  return String(lang)
    .replace(/([a-z])([A-Z])/g, "$1, $2")
    .replace(/,/g, ", ")
    .replace(/\s+/g, " ")
    .trim();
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

function formatSlotDate(slot) {
  const start = new Date(slot.slot_start);
  if (Number.isNaN(start.getTime())) return String(slot.slot_start || "Date unavailable");
  return start.toLocaleDateString("en-IN", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function formatSlotTime(slot) {
  const start = new Date(slot.slot_start);
  const end = slot.slot_end ? new Date(slot.slot_end) : null;
  if (Number.isNaN(start.getTime())) return "Time unavailable";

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
  return endTime ? `${startTime} – ${endTime}` : startTime;
}

export default function AdvisorsBookingPage() {
  const { state: navigationState } = useLocation();
  const {
    activeAdvisorBooking,
    setActiveAdvisorBooking,
    bookedAdvisorSlots,
    setBookedAdvisorSlots,
  } = useJourney();
  const planSpecialisation = navigationState?.planSpecialisation;
  const planName = navigationState?.planName;
  const [advisors, setAdvisors] = useState([]);
  const [slotsByAdvisor, setSlotsByAdvisor] = useState({});
  const [selectedSlot, setSelectedSlot] = useState({});
  const [bookingBusy, setBookingBusy] = useState(false);
  const [releaseBusy, setReleaseBusy] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);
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
  const visibleAdvisors = planSpecialisation
    && !rescheduling
    ? advisors.filter((advisor) => {
        const specialisations = Array.isArray(advisor.specialisations)
          ? advisor.specialisations
          : [advisor.specialisation || advisor.specialization || ""];
        return specialisations.some(
          (specialisation) =>
            String(specialisation).toLowerCase() === planSpecialisation.toLowerCase()
        );
      })
    : advisors;

  async function loadAdvisors() {
    setLoading(true);
    setErrorMsg("");

    const { data: advData, error: advErr } = await supabase.from("advisors").select("*");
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
      if (grouped[key].length < 6) {
        const locallyBooked = bookedAdvisorSlots.includes(s.slot_id);
        grouped[key].push(
          locallyBooked ? { ...s, status: "booked", is_booked: true } : s,
        );
      }
    });

    setAdvisors(advData || []);
    setSlotsByAdvisor(grouped);
    setLoading(false);
  }

  useEffect(() => {
    loadAdvisors();
  }, [bookedAdvisorSlots]);

  const handleBook = async (advisor) => {
    if (activeAdvisorBooking || bookingBusy) return;
    const advId = advisor.advisor_id || advisor.id;
    const slotId = selectedSlot[advId];
    const slot = (slotsByAdvisor[advId] || []).find((s) => s.slot_id === slotId);
    if (!slot || bookedAdvisorSlots.includes(slotId)) return;

    setBookingBusy(true);
    setErrorMsg("");

    const bookingRef = makeBookingId(userEmail);

    const { data, error: updateErr } = await supabase
      .from("advisor_slots")
      .update({
        status: "booked",
        is_booked: true,
        booking_ref: bookingRef,
        locked_at: new Date().toISOString(),
      })
      .eq("slot_id", slotId)
      .eq("is_booked", false)
      .select("slot_id")
      .maybeSingle();

    if (updateErr || !data) {
      setErrorMsg(
        updateErr
          ? `Could not save booking to database (${updateErr.message}). Check that Supabase RLS allows UPDATE on advisor_slots.`
          : "This consultation slot is no longer available. Please choose another slot.",
      );
      setBookingBusy(false);
      return;
    }

    setSlotsByAdvisor((prev) => ({
      ...prev,
      [advId]: (prev[advId] || []).map((s) =>
        s.slot_id === slotId
          ? {
              ...s,
              status: "booked",
              is_booked: true,
              booking_ref: bookingRef,
            }
          : s
      ),
    }));

    setBookedAdvisorSlots((prev) => Array.from(new Set([...prev, slotId])));
    setSelectedSlot((prev) => ({ ...prev, [advId]: null }));
    setActiveAdvisorBooking({
      advisorId: advId,
      advisorName: advisor.name || advisor.advisor_name || "Advisor",
      specialization:
        advisor.specialization ||
        advisor.specialisation ||
        advisor.speciality ||
        advisor.specialty ||
        advisor.expertise ||
        advisor.focus_area ||
        "Life Insurance Specialist",
      email: advisor.email || advisor.contact_email || "support@abhayabima.in",
      userEmail,
      slotId,
      date: formatSlotDate(slot),
      time: formatSlotTime(slot),
      bookingRef,
    });
    setRescheduling(false);
    setBookingBusy(false);
  };

  const releaseActiveBooking = async (startRescheduling) => {
    if (!activeAdvisorBooking || releaseBusy) return;
    setReleaseBusy(true);
    setErrorMsg("");

    const { data, error: releaseErr } = await supabase
      .from("advisor_slots")
      .update({
        status: "available",
        is_booked: false,
        booking_ref: null,
        locked_at: null,
      })
      .eq("slot_id", activeAdvisorBooking.slotId)
      .eq("booking_ref", activeAdvisorBooking.bookingRef)
      .select("slot_id")
      .maybeSingle();

    if (releaseErr || !data) {
      setErrorMsg(
        releaseErr
          ? `Could not release the consultation slot (${releaseErr.message}).`
          : "Could not release the consultation slot. Please refresh and try again.",
      );
      setReleaseBusy(false);
      return;
    }

    setSlotsByAdvisor((prev) => ({
      ...prev,
      [activeAdvisorBooking.advisorId]: (
        prev[activeAdvisorBooking.advisorId] || []
      ).map((slot) =>
        slot.slot_id === activeAdvisorBooking.slotId
          ? {
              ...slot,
              status: "available",
              is_booked: false,
              booking_ref: null,
              locked_at: null,
            }
          : slot,
      ),
    }));
    setBookedAdvisorSlots((prev) =>
      prev.filter((slotId) => slotId !== activeAdvisorBooking.slotId),
    );
    setActiveAdvisorBooking(null);
    setSelectedSlot({});
    setRescheduling(startRescheduling);
    setReleaseBusy(false);
  };

  return (
    <div className="min-h-screen bg-[#FFF8F0] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 rounded-3xl bg-abhaya-maroon p-8 text-white shadow-md">
          <h1 className="text-3xl font-extrabold">Advisor Booking</h1>
          <p className="mt-1 text-sm text-abhaya-cream/90">
            {rescheduling
              ? "Choose an available slot with the same or a different advisor."
              : planSpecialisation && planName
              ? `Specialists for ${planName}. Pick an available date & time slot.`
              : "Choose a specialist and pick an available date & time slot. Booked slots update live for everyone."}
          </p>
        </div>

        {activeAdvisorBooking && (
          <div className="mb-8 rounded-2xl border-2 border-abhaya-orange bg-abhaya-cream/70 p-6 text-abhaya-maroon shadow-sm">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-abhaya-orange" />
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-extrabold">Your Upcoming Consultation</h2>
                <p className="mt-2 text-base font-bold">{activeAdvisorBooking.advisorName}</p>
                <p className="mt-0.5 text-sm">{activeAdvisorBooking.specialization}</p>
                <p className="mt-3 text-sm">
                  <strong>{activeAdvisorBooking.date}</strong>
                  {" • "}
                  <strong>{activeAdvisorBooking.time}</strong>
                </p>
                <p className="mt-1 text-xs text-abhaya-ink/75">
                  Booking ID:{" "}
                  <strong className="rounded bg-white px-2 py-0.5 text-abhaya-orange">
                    {activeAdvisorBooking.bookingRef}
                  </strong>
                </p>
                <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-bold text-abhaya-maroon shadow-sm">
                  <Mail className="h-4 w-4 text-abhaya-orange" />
                  Contact Advisor: {activeAdvisorBooking.email}
                </p>
                <p className="mt-3 text-xs font-semibold text-abhaya-ink/75">
                  You already have an upcoming consultation. Cancel or reschedule it to book another advisor.
                </p>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    disabled={releaseBusy}
                    onClick={() => releaseActiveBooking(true)}
                    className="abhaya-btn-primary inline-flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RefreshCw className="h-4 w-4" />
                    {releaseBusy ? "Releasing Slot..." : "Reschedule"}
                  </button>
                  <button
                    type="button"
                    disabled={releaseBusy}
                    onClick={() => releaseActiveBooking(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-abhaya-maroon px-5 py-3 text-sm font-bold text-abhaya-maroon transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" />
                    {releaseBusy ? "Cancelling..." : "Cancel Booking"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {rescheduling && (
          <p className="mb-6 rounded-xl border border-abhaya-orange/40 bg-abhaya-cream/70 p-4 text-sm font-semibold text-abhaya-maroon">
            Your previous slot has been released. Select a new slot below to complete your reschedule.
          </p>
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
          visibleAdvisors.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visibleAdvisors.map((adv) => {
              const advId = adv.advisor_id || adv.id;
              const slots = slotsByAdvisor[advId] || [];
              return (
                <div key={advId} className="abhaya-card flex flex-col justify-between p-6">
                  <div>
                    {/* Name right beside the icon */}
                    <div className="flex items-center gap-2.5">
                      <UserCheck className="h-7 w-7 shrink-0 text-abhaya-orange" />
                      <h2 className="text-xl font-extrabold text-abhaya-maroon">
                        {adv.name || adv.advisor_name || `Advisor ${advId}`}
                      </h2>
                    </div>

                    {/* Specialization on the next line */}
                    <p className="mt-2 text-sm font-semibold text-abhaya-ink/85">
                      {adv.specialization ||
                        adv.specialisation ||
                        adv.speciality ||
                        adv.specialty ||
                        adv.expertise ||
                        adv.focus_area ||
                        "Life Insurance Specialist"}
                    </p>
                    <p className="mt-0.5 text-xs text-abhaya-ink/60">
                      {formatLanguages(adv.languages || adv.language)}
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
                            const isSlotBooked =
                              slot.is_booked === true ||
                              String(slot.status || "").toLowerCase() === "booked" ||
                              String(slot.status || "").toLowerCase() === "busy" ||
                              bookedAdvisorSlots.includes(sId);
                            const isUnavailable =
                              isSlotBooked || Boolean(activeAdvisorBooking);
                            const isPicked = selectedSlot[advId] === sId;
                            const label = formatSlotLabel(slot);

                            return (
                              <button
                                key={sId}
                                type="button"
                                disabled={isUnavailable}
                                onClick={() =>
                                  setSelectedSlot((prev) => ({ ...prev, [advId]: sId }))
                                }
                                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold transition ${
                                  isUnavailable
                                    ? "cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400"
                                    : isPicked
                                    ? "border-abhaya-maroon bg-abhaya-maroon text-white"
                                    : "border-abhaya-peach bg-[#FFF9F2] text-abhaya-maroon hover:border-abhaya-orange"
                                }`}
                              >
                                <span className={`truncate pr-2 ${isSlotBooked ? "line-through" : ""}`}>
                                  {label}
                                </span>
                                <span className="shrink-0 uppercase">
                                  {isSlotBooked
                                    ? slot.booking_ref
                                      ? `Booked (${slot.booking_ref})`
                                      : "Booked"
                                    : isPicked
                                    ? "Selected"
                                    : activeAdvisorBooking
                                    ? "Unavailable"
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
                    disabled={
                      !selectedSlot[advId] ||
                      bookingBusy ||
                      Boolean(activeAdvisorBooking)
                    }
                    onClick={() => handleBook(adv)}
                    className="abhaya-btn-primary mt-6 inline-flex w-full items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Calendar className="h-4 w-4" />{" "}
                    {bookingBusy ? "Booking..." : "Book Slot"}
                  </button>
                </div>
              );
            })}
            </div>
          ) : (
            <div className="rounded-2xl border border-abhaya-peach/60 bg-white p-8 text-center text-sm text-abhaya-ink/70">
              No advisors are listed for this plan specialization.
            </div>
          )
        )}
      </div>
    </div>
  );
}