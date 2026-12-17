import React, { useState } from 'react';
import { FileCheck2, ShieldAlert } from 'lucide-react';
import { aiTrustAdapter } from '../services/aiTrustServiceAdapter';
import EmptyContractNotice from '../components/layout/EmptyContractNotice';

export default function ClaimsTrustTestPage() {
  const [fields, setFields] = useState({
    insuredName: '',
    dob: '',
    nomineeName: '',
    nomineeRelationship: '',
    policyNumber: '',
    sumAssured: '',
    premium: '',
    paymentFrequency: 'Annual',
    policyStartDate: '',
  });
  const [file, setFile] = useState(null);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    if (!file) {
      setError('Upload a fictional sample policy document (PDF/PNG/JPG) to run OCR verification.');
      return;
    }
    const formData = new FormData();
    formData.append('document', file);
    Object.entries(fields).forEach(([k, v]) => formData.append(k, v));

    setLoading(true);
    try {
      const res = await aiTrustAdapter.runClaimsTrustCheck(formData);
      setReport(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
          <FileCheck2 className="h-6 w-6 text-brand-600" />
          Claims Trust Test — Policy Document Consistency Checker (P1)
        </h1>
        <p className="text-sm text-slate-600">
          Pre-check assistant comparing entered details against OCR-extracted fields from fictional sample policy documents. Does not guarantee claim approval.
        </p>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <span>
          <strong>Privacy &amp; Compliance Notice:</strong> Use fictional sample policy PDFs/images only. Never upload real Aadhaar cards, PAN documents, or live policy certificates.
        </span>
      </div>

      <form onSubmit={handleVerify} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            ['insuredName', 'Insured Full Name Spelling'],
            ['dob', 'Date of Birth (YYYY-MM-DD)'],
            ['nomineeName', 'Nominee Full Name'],
            ['nomineeRelationship', 'Nominee Relationship'],
            ['policyNumber', 'Fictional Policy Number'],
            ['sumAssured', 'Sum Assured (₹)'],
            ['premium', 'Modal Premium (₹)'],
            ['paymentFrequency', 'Payment Frequency'],
            ['policyStartDate', 'Policy Start Date'],
          ].map(([key, label]) => (
            <div key={key}>
              <label className="block text-xs font-semibold text-slate-700">{label}</label>
              <input
                type="text"
                value={fields[key]}
                onChange={(e) => setFields({ ...fields, [key]: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          ))}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Sample Policy Document (PDF / Image) *
          </label>
          <input
            type="file"
            accept=".pdf,.png,.jpg,.jpeg"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-brand-700"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-brand-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {loading ? 'Running OCR & Field Comparison...' : 'Run Claims Trust Check'}
        </button>
      </form>

      {error && (
        <EmptyContractNotice
          title="Claims Trust Test OCR Service Not Connected"
          owner="Member D (feature/ai-trust-tools) & Member A (feature/backend-database)"
          expectedEndpoint="POST /api/claims-check/verify"
          details={error}
        />
      )}

      {report && Array.isArray(report.fields) && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-base font-bold text-slate-900">Document Consistency Report</h2>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2">Field</th>
                <th className="py-2">Entered Value</th>
                <th className="py-2">Extracted Value</th>
                <th className="py-2">Status</th>
                <th className="py-2">Suggested Next Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.fields.map((row, idx) => (
                <tr key={idx}>
                  <td className="py-2 font-semibold">{row.field}</td>
                  <td className="py-2">{row.enteredValue || '—'}</td>
                  <td className="py-2">{row.extractedValue || 'Not found'}</td>
                  <td className="py-2 font-bold">{row.status}</td>
                  <td className="py-2 text-slate-600">{row.nextAction}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
