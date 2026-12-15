import React from 'react';
import { AlertCircle } from 'lucide-react';

export default function EmptyContractNotice({ title, owner, expectedEndpoint, details }) {
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-5 text-amber-950">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div className="space-y-1.5 text-sm">
          <h3 className="font-semibold">{title}</h3>
          <p className="text-amber-900">{details}</p>
          <div className="mt-2 rounded-lg bg-white/80 px-3 py-2 font-mono text-xs text-slate-700">
            Owner: <strong>{owner}</strong> • Expected API/Contract: <code>{expectedEndpoint}</code>
          </div>
        </div>
      </div>
    </div>
  );
}
