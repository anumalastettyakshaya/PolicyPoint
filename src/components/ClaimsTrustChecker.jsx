import React, { useState } from 'react';
import { aiTrustAdapter } from '../services/aiTrustServiceAdapter.js';
import '../styles/aiTrustTools.css';

const EMPTY_FIELDS = {
  insuredName: '',
  age: '',
  gender: '',
  smokerStatus: '',
  nomineeName: '',
  nomineeRelationship: '',
  policyNumber: '',
  policyName: '',
  policyTerm: '',
  sumAssured: '',
  premium: '',
  paymentFrequency: '',
  policyStartDate: '',
};

const FIELD_LABELS = [
  ['insuredName', 'Name of the Policy Holder'],
  ['age', 'Age'],
  ['gender', 'Gender'],
  ['smokerStatus', 'Tobacco / Smoker Status'],
  ['nomineeName', 'Nominee Name'],
  ['nomineeRelationship', 'Nominee Relationship'],
  ['policyNumber', 'Fictional policy number'],
  ['policyName', 'Policy Name'],
  ['policyTerm', 'Policy Term (Years)'],
  ['sumAssured', 'Sum assured'],
  ['premium', 'Premium'],
  ['paymentFrequency', 'Mode of Premium Payment'],
  ['policyStartDate', 'Policy start date'],
];

export default function ClaimsTrustChecker({ service = aiTrustAdapter }) {
  const [fields, setFields] = useState(EMPTY_FIELDS);
  const [file, setFile] = useState(null);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState('');
  const [busy, setBusy] = useState(false);

  async function verify(event) {
    event.preventDefault();
    setError('');
    setReport(null);
    if (!file) {
      setError('Choose a fictional sample policy document to check.');
      return;
    }
    setBusy(true);
    try {
      const result = await service.runClaimsTrustCheck({
        fields,
        file,
        onProgress: (status) => setProgress(status),
      });
      setReport(result);
    } catch (requestError) {
      setError(requestError.message || 'The local document check could not complete.');
    } finally {
      setBusy(false);
      setProgress('');
    }
  }

  return (
    <section className="pp-claims abhaya-card" aria-label="Claims Trust Test">
      <header className="pp-panel-header">
        <div>
          <h2>Policy Details &amp; Document Upload</h2>
          <p>Compare sample policy details with text found in a fictional document.</p>
        </div>
      </header>
      <div className="pp-warning" role="note">
        Use fictional sample documents only. Never select a real policy, Aadhaar, PAN, or other personal document.
        OCR runs in this browser; selected files and transcripts are not uploaded or saved.
      </div>

      <form onSubmit={verify} className="pp-claims-form">
        <div className="pp-field-grid">
          {FIELD_LABELS.map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                type={['age', 'policyTerm'].includes(key) ? 'number' : 'text'}
                min={['age', 'policyTerm'].includes(key) ? '0' : undefined}
                value={fields[key]}
                onChange={(event) => setFields((current) => ({ ...current, [key]: event.target.value }))}
              />
            </label>
          ))}
        </div>
        <label className="pp-file-input">
          Fictional sample document (PDF, PNG, or JPEG)
          <input
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
        </label>
        {file && <p className="pp-status">Selected locally: {file.name}</p>}
        <div className="pp-claims-submit-row">
          <button type="submit" className="pp-primary-btn" disabled={busy || !file}>
            {busy ? 'Checking locally…' : 'Run consistency check'}
          </button>
        </div>
      </form>

      {progress && <p className="pp-status" role="status">{progress}</p>}
      {error && <p className="pp-error" role="alert">{error}</p>}
      {report && (
        <div className="pp-report">
          <div className={`pp-overall-card pp-overall-${String(report.overallStatus || 'REVIEW_REQUIRED').toLowerCase().replace(/_/g, '-')}`}>
            <div className="pp-overall-header">
              <span className="pp-overall-badge">
                {report.overallStatus === 'ALL_MATCHED'
                  ? 'ALL FIELDS VERIFIED'
                  : report.overallStatus === 'MISMATCHES_FOUND'
                    ? 'DISCREPANCIES FOUND'
                    : 'MANUAL REVIEW NEEDED'}
              </span>
              <h3>{report.overallTitle || 'Consistency report'}</h3>
            </div>
            {report.overallExplanation && <p className="pp-overall-copy">{report.overallExplanation}</p>}
            <p className="pp-disclaimer-inline">{report.disclaimer}</p>
          </div>

          {report.ocrWarning && <p className="pp-notice" role="status">{report.ocrWarning}</p>}

          <div className="pp-report-summary" aria-label="Consistency summary counts">
            <span className="pp-summary-pill pp-summary-total">Total checked: {report.summary?.total ?? report.fields.length}</span>
            <span className="pp-summary-pill pp-summary-match">MATCH: {report.summary?.matchCount ?? report.matchingFields?.length ?? 0}</span>
            <span className="pp-summary-pill pp-summary-mismatch">MISMATCH: {report.summary?.mismatchCount ?? report.mismatchingFields?.length ?? 0}</span>
            <span className="pp-summary-pill pp-summary-not-found">NOT FOUND: {report.summary?.notFoundCount ?? report.missingFields?.length ?? 0}</span>
            <span className="pp-summary-pill pp-summary-review">NEEDS MANUAL REVIEW: {report.summary?.manualReviewCount ?? report.manualReviewFields?.length ?? 0}</span>
          </div>

          {Array.isArray(report.mismatchingFields) && report.mismatchingFields.length > 0 && (
            <div className="pp-findings-section pp-findings-mismatch" aria-label="Mismatching fields">
              <h4>Discrepancies Requiring Attention</h4>
              <div className="pp-findings-grid">
                {report.mismatchingFields.map((row) => (
                  <article className="pp-finding-card" key={`mismatch-${row.key}`}>
                    <div className="pp-finding-top">
                      <strong>{row.field}</strong>
                      <span className="pp-result pp-result-mismatch">MISMATCH</span>
                    </div>
                    <div className="pp-compare-pair">
                      <div>
                        <span className="pp-compare-label">Entered</span>
                        <p>{row.enteredValue || '—'}</p>
                      </div>
                      <div>
                        <span className="pp-compare-label">Extracted{row.page != null ? ` (Page ${row.page})` : ''}</span>
                        <p>{row.extractedValue || 'Not found'}</p>
                      </div>
                    </div>
                    <p className="pp-finding-detail">{row.explanation}</p>
                    <p className="pp-finding-why"><strong>Why this matters:</strong> {row.whyItMatters}</p>
                    <p className="pp-finding-next"><strong>Next step:</strong> {row.nextAction}</p>
                  </article>
                ))}
              </div>
            </div>
          )}

          {((report.manualReviewFields?.length ?? 0) > 0 || (report.missingFields?.length ?? 0) > 0) && (
            <div className="pp-findings-section pp-findings-review" aria-label="Fields needing manual review or not found">
              <h4>Unverified / Manual Review Fields</h4>
              <div className="pp-findings-grid">
                {[...(report.manualReviewFields ?? []), ...(report.missingFields ?? [])].map((row) => (
                  <article className="pp-finding-card" key={`review-${row.key}`}>
                    <div className="pp-finding-top">
                      <strong>{row.field}{row.page != null ? ` (Page ${row.page})` : ''}</strong>
                      <span className={`pp-result pp-result-${String(row.status).toLowerCase().replace(/\s+/g, '-')}`}>
                        {row.status}
                      </span>
                    </div>
                    <p className="pp-finding-detail">{row.explanation}</p>
                    <p className="pp-finding-next"><strong>Next step:</strong> {row.nextAction}</p>
                  </article>
                ))}
              </div>
            </div>
          )}

          <div className="pp-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Field &amp; Meaning</th>
                  <th>Entered</th>
                  <th>Document text</th>
                  <th>Status</th>
                  <th>Page</th>
                  <th>Explanation &amp; Recommended Next Steps</th>
                </tr>
              </thead>
              <tbody>
                {report.fields.map((row) => (
                  <tr key={row.key}>
                    <th scope="row">
                      <div>{row.field}</div>
                      {row.fieldDescription && <div className="pp-field-desc">{row.fieldDescription}</div>}
                    </th>
                    <td>{row.enteredValue || '—'}</td>
                    <td>{row.extractedValue || 'Not found'}</td>
                    <td>
                      <span className={`pp-result pp-result-${String(row.status).toLowerCase().replace(/\s+/g, '-')}`}>
                        {row.status}
                      </span>
                    </td>
                    <td>{row.page ?? '—'}</td>
                    <td>
                      <div className="pp-cell-explanation">{row.explanation || row.nextAction}</div>
                      <div className="pp-cell-next"><strong>Next step:</strong> {row.nextAction}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
