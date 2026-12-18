import React, { useState, useEffect, useMemo, useRef } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { bookingService } from "../services/bookingService";
import { useJourney } from "../context/JourneyContext";
import { useTranslation } from "react-i18next";
import {
  Calendar,
  CheckCircle2,
  Mail,
  UserCheck,
  Clock,
  Star,
  X,
  SlidersHorizontal,
  RefreshCw,
  XCircle,
  Download,
} from "lucide-react";

const SPECIALISATION_LABELS = {
  term_protection: "Term Protection",
  women_and_homemakers: "Women & Homemakers",
  first_time_buyers: "First-Time Buyers",
  gig_and_self_employed: "Gig & Self-Employed",
  senior_citizens: "Senior Citizens",
  retirement_planning: "Retirement Planning",
  nri_clients: "NRI Clients",
  ulip_and_investments: "ULIP & Investments",
  child_planning: "Child Planning",
  high_net_worth: "High Net Worth",
  whole_life_and_legacy: "Whole Life & Legacy",
  home_loan_protection: "Home Loan Protection",
  endowment_and_savings: "Endowment & Savings",
  business_owners: "Business Owners",
  claims_and_policy_servicing: "Claims & Policy Servicing",
};

function humanizeToken(token) {
  const clean = String(token || "").trim().toLowerCase();
  if (!clean) return "";
  if (SPECIALISATION_LABELS[clean]) return SPECIALISATION_LABELS[clean];
  return clean
    .replace(/_/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function parseList(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  return String(val)
    .replace(/^\{|\}$/g, "")
    .replace(/"/g, "")
    .split(/[;,]/)
    .map((v) => v.trim())
    .filter(Boolean);
}

function formatList(val, fallback = "", humanize = false) {
  const items = parseList(val);
  if (items.length === 0) return fallback;
  return (humanize ? items.map(humanizeToken) : items).join(", ");
}

const LOCAL_TIME_ZONE = (() => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
  } catch {
    return "Asia/Kolkata";
  }
})();

function listValues(value) {
  if (Array.isArray(value)) return value.map(String).map((item) => item.trim()).filter(Boolean);
  return String(value || "")
    .split(/[;,/]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function advisorSpecialisations(advisor) {
  return listValues(
    advisor.specialisations ||
      advisor.specialization ||
      advisor.specialisation ||
      advisor.speciality ||
      advisor.specialty ||
      advisor.expertise ||
      advisor.focus_area,
  );
}

function advisorModes(advisor) {
  return listValues(
    advisor.consultation_modes ||
      advisor.consultationModes ||
      advisor.mode ||
      advisor.consultation_mode,
  );
}

function readableValue(value) {
  return String(value).replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function icsEscape(value) {
  return String(value || "")
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function toIcsDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function downloadCalendarFile(booking) {
  const start = toIcsDate(booking.slotStart);
  const end = toIcsDate(booking.slotEnd);
  if (!start || !end) return;

  const stamp = toIcsDate(new Date().toISOString());
  const contents = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//AbhayaBima//Advisor Consultation//EN",
    "BEGIN:VEVENT",
    `UID:${icsEscape(booking.bookingRef)}@abhayabima`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${icsEscape(`Consultation with ${booking.advisorName}`)}`,
    `DESCRIPTION:${icsEscape(`${booking.specialization}. ${booking.consultationMode}. Booking reference: ${booking.bookingRef}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([contents], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${booking.bookingRef || "advisor-consultation"}.ics`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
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
    timeZone: LOCAL_TIME_ZONE,
  });
  const startTime = start.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: LOCAL_TIME_ZONE,
  });
  const endTime =
    end && !Number.isNaN(end.getTime())
      ? end.toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
          timeZone: LOCAL_TIME_ZONE,
        })
      : "";
  return endTime ? `${datePart} • ${startTime} – ${endTime}` : `${datePart} • ${startTime}`;
}

// Maps plan categories/names coming from ?plan=... to advisor specialisation keys
function matchesPlanFilter(adv, planFilter) {
  const needle = planFilter.toLowerCase();
  const specs = parseList(adv.specialisations).map((s) => s.toLowerCase());
  const specText = specs.join(" ");

  if (needle.includes("term") && specs.includes("term_protection")) return true;
  if (needle.includes("ulip") && specs.includes("ulip_and_investments")) return true;
  if ((needle.includes("endowment") || needle.includes("saving")) && specs.includes("endowment_and_savings")) return true;
  if ((needle.includes("whole") || needle.includes("legacy")) && specs.includes("whole_life_and_legacy")) return true;

  return (
    specText.includes(needle) ||
    needle.split(/\s+/).some((w) => w.length > 3 && specText.includes(w))
  );
}

function formatSlotDate(slot) {
  const start = new Date(slot.slot_start);
  if (Number.isNaN(start.getTime())) return String(slot.slot_start || "Date unavailable");
  return start.toLocaleDateString("en-IN", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: LOCAL_TIME_ZONE,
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
    timeZone: LOCAL_TIME_ZONE,
  });
  const endTime =
    end && !Number.isNaN(end.getTime())
      ? end.toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
          timeZone: LOCAL_TIME_ZONE,
        })
      : "";
  return endTime ? `${startTime} – ${endTime}` : startTime;
}

export default function AdvisorsBookingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const planFilter = (searchParams.get("plan") || "").trim();
  const { state: navigationState } = useLocation();
  const { t } = useTranslation();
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

  // Optional browse filters
  const [langFilter, setLangFilter] = useState("");
  const [specFilter, setSpecFilter] = useState("");
  const [modeFilter, setModeFilter] = useState("");
  const storedUser = (() => {
    try {
      return JSON.parse(sessionStorage.getItem("abhaya_user")) || {};
    } catch {
      return {};
    }
  })();
  const [customerName, setCustomerName] = useState(storedUser.name || "");
  const [customerEmail, setCustomerEmail] = useState(storedUser.email || "");
  const [fieldErrors, setFieldErrors] = useState({});
  const bookingLock = useRef(false);
  const releaseLock = useRef(false);

  async function loadAdvisors() {
    setLoading(true);
    setErrorMsg("");
    if (!supabase) {
      setAdvisors([]);
      setSlotsByAdvisor({});
      setErrorMsg(t("advisorsBooking.supabaseUnavailable"));
      setLoading(false);
      return;
    }
    try {
      const { data: advData, error: advErr } = await supabase
        .from("advisors")
        .select("*")
        .order("rating", { ascending: false });
      if (advErr) throw advErr;

      const { data: slotData, error: slotErr } = await supabase
        .from("advisor_slots")
        .select("slot_id, advisor_id, slot_start, slot_end, status, locked_at")
        .gt("slot_start", new Date().toISOString())
        .eq("status", "available")
        .order("slot_start", { ascending: true })
        .limit(300);
      if (slotErr) throw slotErr;

      const grouped = {};
      (slotData || []).forEach((slot) => {
        const key = slot.advisor_id;
        if (!grouped[key]) grouped[key] = [];
        if (grouped[key].length < 6) {
          const locallyBooked = bookedAdvisorSlots.includes(slot.slot_id);
          grouped[key].push(
            locallyBooked
              ? { ...slot, status: "booked", is_booked: true }
              : { ...slot, is_booked: false },
          );
        }
      });

      setAdvisors(advData || []);
      setSlotsByAdvisor(grouped);
    } catch (error) {
      setErrorMsg(error.message || t("advisorsBooking.loadError"));
      setLoading(false);
      return;
    }
    setLoading(false);
  }

  useEffect(() => {
    loadAdvisors();
  }, []);

  // Build dropdown options dynamically from the loaded advisors
  const filterOptions = useMemo(() => {
    const langs = new Set();
    const specs = new Set();
    const modes = new Set();

    advisors.forEach((adv) => {
      parseList(adv.languages).forEach((l) => langs.add(l));
      parseList(adv.specialisations).forEach((s) => specs.add(s));
      parseList(adv.consultation_modes).forEach((m) => modes.add(m.toLowerCase()));
    });

    return {
      languages: Array.from(langs).sort(),
      specialisations: Array.from(specs).sort(),
      modes: Array.from(modes).sort(),
    };
  }, [advisors]);

  const visibleAdvisors = useMemo(() => {
    let list = advisors;

    if (planSpecialisation && !rescheduling) {
      list = list.filter((adv) => {
        const specialisations = Array.isArray(adv.specialisations)
          ? adv.specialisations
          : [adv.specialisation || adv.specialization || ""];
        return specialisations.some(
          (specialisation) =>
            String(specialisation).toLowerCase() === planSpecialisation.toLowerCase()
        );
      });
    }

    if (planFilter) {
      const matched = list.filter((adv) => matchesPlanFilter(adv, planFilter));
      if (matched.length > 0) list = matched;
    }

    if (langFilter) {
      list = list.filter((adv) =>
        parseList(adv.languages).some((l) => l.toLowerCase() === langFilter.toLowerCase())
      );
    }

    if (specFilter) {
      list = list.filter((adv) =>
        parseList(adv.specialisations).some((s) => s.toLowerCase() === specFilter.toLowerCase())
      );
    }

    if (modeFilter) {
      list = list.filter((adv) =>
        parseList(adv.consultation_modes).some((m) => m.toLowerCase() === modeFilter.toLowerCase())
      );
    }

    return list;
  }, [advisors, planFilter, planSpecialisation, rescheduling, langFilter, specFilter, modeFilter]);

  const hasActiveFilters = Boolean(planFilter || langFilter || specFilter || modeFilter);

  const clearAllFilters = () => {
    if (planFilter) setSearchParams({});
    setLangFilter("");
    setSpecFilter("");
    setModeFilter("");
  };

  const handleBook = async (advisor) => {
    if (activeAdvisorBooking || bookingLock.current) return;
    const advId = advisor.advisor_id || advisor.id;
    const slotId = selectedSlot[advId];
    const slot = (slotsByAdvisor[advId] || []).find((s) => s.slot_id === slotId);
    const slotStart = Date.parse(slot?.slot_start);
    if (
      !slot ||
      bookedAdvisorSlots.includes(slotId) ||
      !Number.isFinite(slotStart) ||
      slotStart <= Date.now()
    ) {
      setErrorMsg(t("advisorsBooking.slotUnavailable"));
      return;
    }

    const errors = {};
    const normalizedName = customerName.trim();
    const normalizedEmail = customerEmail.trim();
    if (normalizedName.length < 2) {
      errors.name = t("advisorsBooking.nameError");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      errors.email = t("advisorsBooking.emailError");
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    bookingLock.current = true;
    setBookingBusy(true);
    setErrorMsg("");
    try {
      const modes = advisorModes(advisor);
      const consultationMode =
        modeFilter && modes.some((mode) => mode.toLowerCase() === modeFilter.toLowerCase())
          ? modes.find((mode) => mode.toLowerCase() === modeFilter.toLowerCase())
          : modes[0] || null;
      const userId =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
          String(storedUser.id || ""),
        )
          ? storedUser.id
          : null;
      const booking = await bookingService.createBooking({
        advisorId: advId,
        slotId,
        customerName: normalizedName,
        customerEmail: normalizedEmail,
        userId,
        consultationMode,
      });
      const bookingRef = booking.bookingReference;
      setSlotsByAdvisor((previous) => ({
        ...previous,
        [advId]: (previous[advId] || []).map((item) =>
          item.slot_id === slotId
            ? {
                ...item,
                status: "booked",
                is_booked: true,
                booking_ref: bookingRef,
              }
            : item,
        ),
      }));
      setBookedAdvisorSlots((previous) =>
        Array.from(new Set([...previous, slotId])),
      );
      setSelectedSlot((previous) => ({ ...previous, [advId]: null }));
      setActiveAdvisorBooking({
        advisorId: advId,
        advisorName:
          booking.advisorName || advisor.name || advisor.advisor_name || "Advisor",
        specialization:
          advisorSpecialisations(advisor).map(readableValue).join(", ") ||
          t("advisorsBooking.specialist"),
        email: advisor.email || advisor.contact_email || "",
        userEmail: normalizedEmail,
        customerName: normalizedName,
        consultationMode:
          booking.consultationMode || consultationMode || t("advisorsBooking.modeUnavailable"),
        slotId,
        slotStart: booking.slotStart || slot.slot_start,
        slotEnd: booking.slotEnd || slot.slot_end,
        date: formatSlotDate({ slot_start: booking.slotStart || slot.slot_start }),
        time: formatSlotTime({
          slot_start: booking.slotStart || slot.slot_start,
          slot_end: booking.slotEnd || slot.slot_end,
        }),
        bookingRef,
      });
      setRescheduling(false);
    } catch (error) {
      if (error.status === 409) {
        setErrorMsg(
          error.code === "ACTIVE_BOOKING_EXISTS"
            ? t("advisorsBooking.activeBookingConflict")
            : t("advisorsBooking.slotTaken"),
        );
        if (error.code !== "ACTIVE_BOOKING_EXISTS") {
          setSelectedSlot((previous) => ({ ...previous, [advId]: null }));
        }
        loadAdvisors();
      } else if (!error.status) {
        setErrorMsg(t("advisorsBooking.networkError"));
      } else {
        setErrorMsg(error.message || t("advisorsBooking.bookingError"));
      }
    } finally {
      bookingLock.current = false;
      setBookingBusy(false);
    }
  };

  const releaseActiveBooking = async (startRescheduling) => {
    if (!activeAdvisorBooking || releaseLock.current) return;
    releaseLock.current = true;
    setReleaseBusy(true);
    setErrorMsg("");
    try {
      await bookingService.cancelBooking({
        bookingReference: activeAdvisorBooking.bookingRef,
        customerEmail: activeAdvisorBooking.userEmail || customerEmail,
      });
      setSlotsByAdvisor((previous) => ({
        ...previous,
        [activeAdvisorBooking.advisorId]: (
          previous[activeAdvisorBooking.advisorId] || []
        ).map((slot) =>
          slot.slot_id === activeAdvisorBooking.slotId
            ? { ...slot, status: "available", is_booked: false, booking_ref: null }
            : slot,
        ),
      }));
      setBookedAdvisorSlots((previous) =>
        previous.filter((slotId) => slotId !== activeAdvisorBooking.slotId),
      );
      setActiveAdvisorBooking(null);
      setSelectedSlot({});
      setRescheduling(startRescheduling);
      if (startRescheduling) {
        setSearchParams({});
        setLangFilter("");
        setSpecFilter("");
        setModeFilter("");
      }
    } catch (error) {
      setErrorMsg(
        error.status === 409
          ? t("advisorsBooking.bookingNotActive")
          : !error.status
            ? t("advisorsBooking.networkError")
            : error.message || t("advisorsBooking.cancelError"),
      );
    } finally {
      releaseLock.current = false;
      setReleaseBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8F0] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 rounded-3xl bg-abhaya-maroon p-8 text-white shadow-md">
          <h1 className="text-3xl font-extrabold">{t("advisorsBooking.title")}</h1>
          <p className="mt-1 text-sm text-abhaya-cream/90">
            {rescheduling
              ? t("advisorsBooking.rescheduleIntro")
              : planSpecialisation && planName
                ? t("advisorsBooking.planIntro", { planName })
                : t("advisorsBooking.intro")}
          </p>
        </div>

        {/* Optional Filters Bar */}
        {!loading && advisors.length > 0 && (
          <div className="mb-6 rounded-2xl border border-abhaya-peach/70 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-abhaya-maroon">
                <SlidersHorizontal className="h-3.5 w-3.5 text-abhaya-orange" /> Filter:
              </span>

              <select
                value={specFilter}
                onChange={(e) => setSpecFilter(e.target.value)}
                className="rounded-xl border border-abhaya-peach bg-[#FFF9F2] px-3 py-1.5 text-xs font-bold text-abhaya-maroon focus:border-abhaya-orange focus:outline-none"
              >
                <option value="">All Specialisations</option>
                {filterOptions.specialisations.map((s) => (
                  <option key={s} value={s}>
                    {humanizeToken(s)}
                  </option>
                ))}
              </select>

              <select
                value={langFilter}
                onChange={(e) => setLangFilter(e.target.value)}
                className="rounded-xl border border-abhaya-peach bg-[#FFF9F2] px-3 py-1.5 text-xs font-bold text-abhaya-maroon focus:border-abhaya-orange focus:outline-none"
              >
                <option value="">All Languages</option>
                {filterOptions.languages.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>

              <select
                value={modeFilter}
                onChange={(e) => setModeFilter(e.target.value)}
                className="rounded-xl border border-abhaya-peach bg-[#FFF9F2] px-3 py-1.5 text-xs font-bold text-abhaya-maroon focus:border-abhaya-orange focus:outline-none"
              >
                <option value="">All Modes</option>
                {filterOptions.modes.map((m) => (
                  <option key={m} value={m}>
                    {humanizeToken(m)}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="ml-auto inline-flex items-center gap-1 rounded-full border border-abhaya-maroon px-3 py-1 text-xs font-bold text-abhaya-maroon transition hover:bg-abhaya-maroon hover:text-white"
                >
                  <X className="h-3.5 w-3.5" /> Reset Filters
                </button>
              )}
            </div>
          </div>
        )}

        {planFilter && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-abhaya-orange/40 bg-[#FFF9F2] px-5 py-3 text-sm text-abhaya-maroon">
            <span>
              Showing advisors specialized in <strong>{planFilter}</strong>
            </span>
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="inline-flex items-center gap-1 rounded-full border border-abhaya-maroon px-3 py-1 text-xs font-bold hover:bg-abhaya-maroon hover:text-white"
            >
              <X className="h-3.5 w-3.5" /> Show All Advisors
            </button>
          </div>
        )}

        {activeAdvisorBooking && (
          <div className="mb-8 rounded-2xl border-2 border-abhaya-orange bg-abhaya-cream/70 p-6 text-abhaya-maroon shadow-sm">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-abhaya-orange" />
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-extrabold">
                  {t("advisorsBooking.upcomingTitle")}
                </h2>
                <p className="mt-2 text-base font-bold">{activeAdvisorBooking.advisorName}</p>
                <p className="mt-0.5 text-sm">{activeAdvisorBooking.specialization}</p>
                <p className="mt-3 text-sm">
                  <strong>{activeAdvisorBooking.date}</strong>
                  {" • "}
                  <strong>{activeAdvisorBooking.time}</strong>
                </p>
                <p className="mt-1 text-sm">
                  <strong>{t("advisorsBooking.mode")}:</strong>{" "}
                  {readableValue(
                    activeAdvisorBooking.consultationMode ||
                      t("advisorsBooking.modeUnavailable"),
                  )}
                </p>
                <p className="mt-1 text-xs text-abhaya-ink/75">
                  {t("advisorsBooking.bookingReference")}:{" "}
                  <strong className="rounded bg-white px-2 py-0.5 text-abhaya-orange">
                    {activeAdvisorBooking.bookingRef}
                  </strong>
                </p>
                {activeAdvisorBooking.email && (
                  <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-bold text-abhaya-maroon shadow-sm">
                    <Mail className="h-4 w-4 text-abhaya-orange" />
                    {t("advisorsBooking.contactAdvisor")}: {activeAdvisorBooking.email}
                  </p>
                )}
                <p className="mt-3 text-xs font-semibold text-abhaya-ink/75">
                  {t("advisorsBooking.activeBookingNote")}
                </p>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    disabled={releaseBusy || bookingBusy}
                    onClick={() => releaseActiveBooking(true)}
                    className="abhaya-btn-primary inline-flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RefreshCw className="h-4 w-4" />
                    {releaseBusy
                      ? t("advisorsBooking.releasing")
                      : t("advisorsBooking.reschedule")}
                  </button>
                  <button
                    type="button"
                    disabled={releaseBusy || bookingBusy}
                    onClick={() => releaseActiveBooking(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-abhaya-maroon px-5 py-3 text-sm font-bold text-abhaya-maroon transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" />
                    {releaseBusy
                      ? t("advisorsBooking.cancelling")
                      : t("advisorsBooking.cancel")}
                  </button>
                  <button
                    type="button"
                    disabled={!activeAdvisorBooking.slotStart || !activeAdvisorBooking.slotEnd}
                    onClick={() => downloadCalendarFile(activeAdvisorBooking)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-abhaya-maroon px-5 py-3 text-sm font-bold text-abhaya-maroon transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Download className="h-4 w-4" />
                    {t("advisorsBooking.addToCalendar")}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {rescheduling && (
          <p className="mb-6 rounded-xl border border-abhaya-orange/40 bg-abhaya-cream/70 p-4 text-sm font-semibold text-abhaya-maroon">
            {t("advisorsBooking.reschedulePrompt")}
          </p>
        )}

        {errorMsg && (
          <div role="alert" className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
            {errorMsg}
          </div>
        )}

        {!activeAdvisorBooking && !loading && advisors.length > 0 && (
          <>
            <section className="mb-6 rounded-2xl border border-abhaya-peach/60 bg-white p-5 shadow-sm">
              <h2 className="text-base font-extrabold text-abhaya-maroon">
                {t("advisorsBooking.customerDetails")}
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="booking-customer-name"
                    className="block text-sm font-semibold text-abhaya-maroon"
                  >
                    {t("advisorsBooking.name")}
                  </label>
                  <input
                    id="booking-customer-name"
                    type="text"
                    autoComplete="name"
                    required
                    value={customerName}
                    onChange={(event) => {
                      setCustomerName(event.target.value);
                      setFieldErrors((previous) => ({ ...previous, name: "" }));
                    }}
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={fieldErrors.name ? "booking-name-error" : undefined}
                    className="mt-1 w-full rounded-xl border border-abhaya-peach bg-[#FFF9F2] px-3 py-2 text-sm text-abhaya-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-abhaya-maroon"
                  />
                  {fieldErrors.name && (
                    <p id="booking-name-error" className="mt-1 text-xs font-semibold text-red-700">
                      {fieldErrors.name}
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="booking-customer-email"
                    className="block text-sm font-semibold text-abhaya-maroon"
                  >
                    {t("advisorsBooking.email")}
                  </label>
                  <input
                    id="booking-customer-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={customerEmail}
                    onChange={(event) => {
                      setCustomerEmail(event.target.value);
                      setFieldErrors((previous) => ({ ...previous, email: "" }));
                    }}
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? "booking-email-error" : undefined}
                    className="mt-1 w-full rounded-xl border border-abhaya-peach bg-[#FFF9F2] px-3 py-2 text-sm text-abhaya-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-abhaya-maroon"
                  />
                  {fieldErrors.email && (
                    <p id="booking-email-error" className="mt-1 text-xs font-semibold text-red-700">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>
              </div>
            </section>
          </>
        )}

        {loading ? (
          <div className="rounded-2xl border border-abhaya-peach/60 bg-white p-12 text-center text-sm text-abhaya-ink/70">
            {t("advisorsBooking.loading")}
          </div>
        ) : visibleAdvisors.length === 0 ? (
          <div className="rounded-2xl border border-abhaya-peach/60 bg-white p-12 text-center">
            <p className="text-sm font-bold text-abhaya-maroon">
              No advisors match the selected filters.
            </p>
            <button
              type="button"
              onClick={clearAllFilters}
              className="abhaya-btn-primary mt-4 inline-flex items-center gap-1.5 px-5 py-2 text-xs"
            >
              Show All Advisors
            </button>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visibleAdvisors.map((adv) => {
              const advId = adv.advisor_id || adv.id;
              const slots = slotsByAdvisor[advId] || [];
              const specs = formatList(adv.specialisations, "Life Insurance Specialist", true);
              const langs = formatList(adv.languages, "English");
              const modes = formatList(adv.consultation_modes, "", true);

              return (
                <div key={advId} className="abhaya-card flex flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <UserCheck className="h-7 w-7 shrink-0 text-abhaya-orange" />
                      <h2 className="text-xl font-extrabold text-abhaya-maroon">
                        {adv.advisor_name || `Advisor ${advId}`}
                      </h2>
                    </div>

                    <p className="mt-2 text-sm font-bold text-abhaya-orange">{specs}</p>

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
                        <p className="text-xs text-abhaya-ink/50">
                          {t("advisorsBooking.noSlots")}
                        </p>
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
                              isSlotBooked || Boolean(activeAdvisorBooking) || bookingBusy;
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
                                      ? t("advisorsBooking.selected")
                                      : activeAdvisorBooking
                                        ? t("advisorsBooking.unavailable")
                                        : t("advisorsBooking.available")}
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
                    {bookingBusy
                      ? t("advisorsBooking.booking")
                      : t("advisorsBooking.bookSlot")}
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