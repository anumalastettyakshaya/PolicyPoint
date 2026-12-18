import React from 'react';
import { ShieldCheck } from 'lucide-react';
import ClaimsTrustChecker from '../components/ClaimsTrustChecker.jsx';

export default function ClaimsTrustTestPage() {
  return (
    <div className="min-h-screen bg-[#FFF8F0] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="rounded-3xl bg-abhaya-maroon p-8 text-white shadow-md">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-abhaya-peach">
            <ShieldCheck className="h-3.5 w-3.5" /> Local Document Check · No Claim Decision
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Claims Trust Test</h1>
          <p className="mt-1 text-sm text-abhaya-cream/90">
            Browser-local OCR consistency check comparing entered policy details against fictional sample policy documents.
          </p>
        </div>

        <ClaimsTrustChecker />
      </div>
    </div>
  );
}