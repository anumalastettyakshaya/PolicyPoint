import React, { useState } from "react";
import { Calendar, CheckCircle2, Mail, UserCheck, Clock } from "lucide-react";

const ADVISORS = [
  {
    id: "adv-1",
    name: "Ananya Rao",
    spec: "Term & Family Protection",
    lang: "English, Telugu, Hindi",
    email: "ananya.rao@abhayabhima.in",
    slots: [
      { id: "s1", time: "10:00 AM - 10:30 AM", status: "busy" },
      { id: "s2", time: "11:00 AM - 11:30 AM", status: "empty" },
      { id: "s3", time: "02:30 PM - 03:00 PM", status: "empty" },
      { id: "s4", time: "04:00 PM - 04:30 PM", status: "busy" },
    ],
  },
  {
    id: "adv-2",
    name: "Rohan Mehta",
    spec: "Retirement & Whole Life",
    lang: "English, Hindi",
    email: "rohan.mehta@abhayabhima.in",
    slots: [
      { id: "s5", time: "09:30 AM - 10:00 AM", status: "empty" },
      { id: "s6", time: "12:00 PM - 12:30 PM", status: "busy" },
      { id: "s7", time: "03:00 PM - 03:30 PM", status: "empty" },
      { id: "s8", time: "05:00 PM - 05:30 PM", status: "empty" },
    ],
  },
  {
    id: "adv-3",
    name: "Priya Nair",
    spec: "Child Education & ULIP",
    lang: "English, Malayalam, Hindi",
    email: "priya.nair@abhayabhima.in",
    slots: [
      { id: "s9", time: "10:30 AM - 11:00 AM", status: "busy" },
      { id: "s10", time: "01:00 PM - 01:30 PM", status: "busy" },
      { id: "s11", time: "03:30 PM - 04:00 PM", status: "empty" },
      { id: "s12", time: "04:30 PM - 05:00 PM", status: "empty" },
    ],
  },
];

export default function AdvisorsBookingPage() {
  const [selectedSlot, setSelectedSlot] = useState({});
  const [booking, setBooking] = useState(null);

  const handleBook = (advisor) => {
    const slotId = selectedSlot[advisor.id];
    const slot = advisor.slots.find((s) => s.id === slotId);
    if (!slot) return;

    setBooking({
      advisorName: advisor.name,
      email: advisor.email,
      time: slot.time,
      ref: `ABH-${Math.floor(100000 + Math.random() * 900000)}`,
    });
  };

  return (
    <div className="min-h-screen bg-[#FFF8F0] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 rounded-3xl bg-abhaya-maroon p-8 text-white shadow-md">
          <h1 className="text-3xl font-extrabold">Advisor Booking</h1>
          <p className="mt-1 text-sm text-abhaya-cream/90">
            Check each advisor's busy and available slots, choose an empty one, and get their direct contact email.
          </p>
        </div>

        {/* Booking Confirmation Card with Advisor Email */}
        {booking && (
          <div className="mb-8 rounded-2xl border-2 border-abhaya-orange bg-abhaya-cream/70 p-6 text-abhaya-maroon shadow-sm">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-abhaya-orange" />
              <div>
                <h2 className="text-lg font-extrabold">
                  Slot Confirmed with {booking.advisorName}
                </h2>
                <p className="mt-1 text-sm">
                  Time: <strong>{booking.time}</strong> • Reference:{" "}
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

        {/* Advisors & Slot Schedules */}
        <div className="grid gap-6 lg:grid-cols-3">
          {ADVISORS.map((adv) => (
            <div key={adv.id} className="abhaya-card flex flex-col justify-between p-6">
              <div>
                <UserCheck className="mb-3 h-7 w-7 text-abhaya-orange" />
                <h2 className="text-xl font-extrabold text-abhaya-maroon">{adv.name}</h2>
                <p className="mt-1 text-sm font-semibold text-abhaya-ink/80">{adv.spec}</p>
                <p className="mt-0.5 text-xs text-abhaya-ink/60">{adv.lang}</p>

                <div className="mt-5">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-abhaya-maroon">
                    <Clock className="h-3.5 w-3.5 text-abhaya-orange" /> Today's Schedule
                  </p>
                  <div className="space-y-2">
                    {adv.slots.map((slot) => {
                      const isBusy = slot.status === "busy";
                      const isPicked = selectedSlot[adv.id] === slot.id;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            setSelectedSlot((prev) => ({ ...prev, [adv.id]: slot.id }))
                          }
                          className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold transition ${
                            isBusy
                              ? "cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400 line-through"
                              : isPicked
                              ? "border-abhaya-maroon bg-abhaya-maroon text-white"
                              : "border-abhaya-peach bg-[#FFF9F2] text-abhaya-maroon hover:border-abhaya-orange"
                          }`}
                        >
                          <span>{slot.time}</span>
                          <span className="uppercase">
                            {isBusy ? "Busy" : isPicked ? "Selected" : "Available"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={!selectedSlot[adv.id]}
                onClick={() => handleBook(adv)}
                className="abhaya-btn-primary mt-6 inline-flex w-full items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Calendar className="h-4 w-4" /> Book Selected Slot
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}