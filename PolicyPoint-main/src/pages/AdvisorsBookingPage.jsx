import React, { useEffect, useState } from 'react';
import { CalendarCheck, CheckCircle2, Globe, Award } from 'lucide-react';
import { advisoryAdapter } from '../services/advisoryServiceAdapter';
import { useJourney } from '../context/JourneyContext';
import JourneyStepper from '../components/layout/JourneyStepper';
import EmptyContractNotice from '../components/layout/EmptyContractNotice';

export default function AdvisorsBookingPage() {
  const { user, bookingConfirmation, setBookingConfirmation } = useJourney();
  const [advisors, setAdvisors] = useState([]);
  const [selectedAdvisor, setSelectedAdvisor] = useState(null);
  const [slots, setSlots] = useState([]);
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [loading, setLoading] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [error, setError] = useState('');

  // Verified consultation feedback state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);

  useEffect(() => {
    advisoryAdapter
      .getAdvisors()
      .then((res) => setAdvisors(Array.isArray(res) ? res : res.advisors || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleSelectAdvisor = async (advisor) => {
    setSelectedAdvisor(advisor);
    setSelectedSlotId('');
    setError('');
    try {
      const res = await advisoryAdapter.getAdvisorSlots(advisor.advisorId);
      setSlots(Array.isArray(res) ? res : res.slots || []);
    } catch (err) {
      setSlots([]);
      setError(err.message);
    }
  };

  const handleBookSlot = async (e) => {
    e.preventDefault();
    if (!selectedAdvisor || !selectedSlotId || !customerName.trim() || !customerEmail.trim()) {
      setError('Select an advisor, an available time slot, and enter your name and email.');
      return;
    }
    setBookingLoading(true);
    setError('');
    try {
      const res = await advisoryAdapter.bookConsultation({
        advisorId: selectedAdvisor.advisorId,
        slotId: selectedSlotId,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
      });
      setBookingConfirmation(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setBookingLoading(false);
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!bookingConfirmation?.bookingReference) return;
    try {
      await advisoryAdapter.submitFeedback({
        bookingReference: bookingConfirmation.bookingReference,
        advisorId: selectedAdvisor?.advisorId,
        rating,
        comment,
      });
      setFeedbackSent(true);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <JourneyStepper currentStage={4} />

      <div>
        <h1 className="text-2xl font-bold text-slate-900">Stage 4: Digital Advisory & Slot Booking</h1>
        <p className="text-sm text-slate-600">
          Schedule a consultation using the official 15-advisor &amp; 2,201-slot dataset.
        </p>
      </div>

      {bookingConfirmation && (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-6 text-emerald-950 shadow-sm">
          <div className="flex items-center gap-2 text-lg font-bold text-emerald-900">
            <CheckCircle2 className="h-6 w-6 text-emerald-600" />
            Consultation Booking Confirmed
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
            <div className="rounded-lg bg-white p-3">
              <span className="text-slate-500">Booking Reference</span>
              <p className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                {bookingConfirmation.bookingReference}
              </p>
            </div>
            <div className="rounded-lg bg-white p-3">
              <span className="text-slate-500">Advisor</span>
              <p className="mt-0.5 font-bold text-slate-900">
                {bookingConfirmation.advisorName || selectedAdvisor?.name}
              </p>
            </div>
            <div className="rounded-lg bg-white p-3">
              <span className="text-slate-500">Confirmed Slot</span>
              <p className="mt-0.5 font-bold text-slate-900">{bookingConfirmation.slotLabel || selectedSlotId}</p>
            </div>
          </div>

          {/* Verified Consultation Feedback */}
          <div className="mt-5 border-t border-emerald-200 pt-4">
            <h3 className="text-xs font-bold uppercase text-emerald-900">
              Verified Consultation Feedback (Unlocked via Booking Reference)
            </h3>
            {feedbackSent ? (
              <p className="mt-1 text-xs font-semibold text-emerald-800">Thank you — your verified review has been recorded.</p>
            ) : (
              <form onSubmit={handleFeedbackSubmit} className="mt-2 flex flex-wrap items-center gap-2">
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>{r} ★</option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Share feedback on your advisory session..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="min-w-[240px] flex-1 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  Submit Verified Review
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading official advisors...</p>
      ) : advisors.length === 0 ? (
        <EmptyContractNotice
          title="Official 15-Advisor Dataset Not Connected"
          owner="Member A (feature/backend-database)"
          expectedEndpoint="GET /api/advisors & GET /api/advisors/:id/slots"
          details={
            error ||
            'No fictional advisors are hardcoded in the frontend. Connect Member A’s advisor and slot endpoints backed by advisors.csv and advisor_slots.csv.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Advisor List */}
          <div className="space-y-3 lg:col-span-7">
            {advisors.map((adv) => {
              const active = selectedAdvisor?.advisorId === adv.advisorId;
              return (
                <div
                  key={adv.advisorId}
                  onClick={() => handleSelectAdvisor(adv)}
                  className={`cursor-pointer rounded-2xl border p-4 transition ${
                    active ? 'border-brand-600 bg-brand-50/50 shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-slate-900">{adv.name}</h3>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      {adv.mode || 'Video / Call'}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-600">
                    <span className="flex items-center gap-1">
                      <Award className="h-3.5 w-3.5 text-brand-600" />
                      {adv.specialization}
                    </span>
                    <span className="flex items-center gap-1">
                      <Globe className="h-3.5 w-3.5 text-brand-600" />
                      {Array.isArray(adv.languages) ? adv.languages.join(', ') : adv.languages}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Slot Picker & Confirmation Form */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <CalendarCheck className="h-5 w-5 text-brand-600" />
              Select Consultation Slot
            </h2>

            {!selectedAdvisor ? (
              <p className="mt-3 text-xs text-slate-500">Choose an advisor on the left to view available slots.</p>
            ) : (
              <form onSubmit={handleBookSlot} className="mt-4 space-y-4">
                <div>
                  <p className="mb-2 text-xs font-semibold text-slate-700">
                    Available Slots for {selectedAdvisor.name}
                  </p>
                  {slots.length === 0 ? (
                    <p className="text-xs text-amber-700">No open slots returned for this advisor.</p>
                  ) : (
                    <div className="grid max-h-48 grid-cols-2 gap-2 overflow-y-auto">
                      {slots.map((s) => (
                        <button
                          key={s.slotId}
                          type="button"
                          disabled={s.isBooked}
                          onClick={() => setSelectedSlotId(s.slotId)}
                          className={`rounded-lg border px-2.5 py-2 text-left text-xs ${
                            s.isBooked
                              ? 'cursor-not-allowed border-slate-100 bg-slate-100 text-slate-400 line-through'
                              : selectedSlotId === s.slotId
                              ? 'border-brand-600 bg-brand-600 font-semibold text-white'
                              : 'border-slate-200 hover:border-brand-400'
                          }`}
                        >
                          <div>{s.date}</div>
                          <div className="text-[11px] opacity-90">{s.timeRange}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <input
                    type="text"
                    placeholder="Your Full Name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <input
                    type="email"
                    placeholder="Your Email Address"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>

                {error && <p className="text-xs text-rose-600">{error}</p>}

                <button
                  type="submit"
                  disabled={bookingLoading}
                  className="w-full rounded-xl bg-brand-600 py-2.5 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {bookingLoading ? 'Locking Slot...' : 'Confirm Advisor Booking'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
