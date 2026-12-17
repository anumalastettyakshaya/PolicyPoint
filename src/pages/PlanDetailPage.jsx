import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarCheck, ShieldCheck } from "lucide-react";

export default function PlanDetailPage() {
  const { productId } = useParams();
  const [cover, setCover] = useState(100);
  const [tenure, setTenure] = useState(20);
  const estimatedMonthly = Math.round((cover * 12) / (tenure > 25 ? 0.9 : 1));

  return (
    <div className="min-h-screen bg-[#FFF8F0] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <Link
          to="/recommendations"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-bold text-abhaya-maroon hover:text-abhaya-orange"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Suggestions
        </Link>

        <div className="overflow-hidden rounded-3xl border border-abhaya-peach/60 bg-white shadow-md">
          <div className="bg-abhaya-orange p-8 text-white">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
              <ShieldCheck className="h-3.5 w-3.5" /> Plan ID: {productId}
            </span>
            <h1 className="mt-2 text-3xl font-extrabold">Customize Your Coverage</h1>
          </div>

          <div className="space-y-8 p-8">
            <div>
              <div className="mb-2 flex justify-between text-sm font-bold text-abhaya-maroon">
                <span>Sum Assured</span>
                <span>₹{cover} Lakhs</span>
              </div>
              <input
                type="range"
                min="25"
                max="300"
                step="25"
                value={cover}
                onChange={(e) => setCover(Number(e.target.value))}
                className="w-full accent-abhaya-orange"
              />
            </div>

            <div>
              <div className="mb-2 flex justify-between text-sm font-bold text-abhaya-maroon">
                <span>Policy Tenure</span>
                <span>{tenure} Years</span>
              </div>
              <input
                type="range"
                min="10"
                max="40"
                step="5"
                value={tenure}
                onChange={(e) => setTenure(Number(e.target.value))}
                className="w-full accent-abhaya-maroon"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-abhaya-cream/60 p-6">
              <div>
                <p className="text-xs font-bold uppercase text-abhaya-maroon">Estimated Monthly Premium</p>
                <p className="text-3xl font-extrabold text-abhaya-orange">₹{estimatedMonthly}/mo</p>
              </div>
              <Link to="/advisors" className="abhaya-btn-primary inline-flex items-center gap-2 px-7 py-3">
                <CalendarCheck className="h-4 w-4" /> Book Advisor Review
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}