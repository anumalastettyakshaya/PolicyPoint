import test from 'node:test';
import assert from 'node:assert/strict';
import { extractPolicyFields } from '../src/document/fieldExtractor.js';
import { buildClaimsTrustReport, comparePolicyFields } from '../src/document/documentComparator.js';

test('extracts labelled fields and remembers page references', () => {
  const fields = extractPolicyFields([
    { pageNumber: 1, text: 'Insured Name: Neel Sample\nDate of Birth: 1990-02-03\nPolicy Number: DEMO-123' },
    { pageNumber: 2, text: 'Nominee Name: Mira Sample\nSum Assured: Rs 1,000,000' },
  ]);
  assert.deepEqual(fields.insuredName, { value: 'Neel Sample', page: 1 });
  assert.deepEqual(fields.nomineeName, { value: 'Mira Sample', page: 2 });
  assert.deepEqual(fields.sumAssured, { value: 'Rs 1,000,000', page: 2 });
});

test('compares all requested fields into matching, mismatching and missing states', () => {
  const entered = {
    insuredName: 'Neel Sample',
    dob: '1990-02-03',
    policyNumber: 'DEMO-123',
    sumAssured: '1000000',
    premium: '12000',
  };
  const extracted = {
    insuredName: { value: 'Neel Sample', page: 1 },
    dob: { value: '1990-02-03', page: 1 },
    policyNumber: { value: 'DEMO-999', page: 1 },
    sumAssured: { value: 'Rs 1,000,000', page: 2 },
    premium: { value: 'Rs 10,000', page: 2 },
  };
  const rows = comparePolicyFields(entered, extracted);
  const report = buildClaimsTrustReport(rows);

  assert.equal(rows.length, 9);
  assert.equal(rows.find((row) => row.key === 'insuredName').status, 'MATCH');
  assert.equal(rows.find((row) => row.key === 'policyNumber').status, 'MISMATCH');
  assert.equal(rows.find((row) => row.key === 'premium').status, 'MISMATCH');
  assert.equal(rows.find((row) => row.key === 'nomineeName').status, 'NOT FOUND');
  assert.equal(rows.find((row) => row.key === 'sumAssured').page, 2);
  assert.equal(report.matchingFields.length, 3);
  assert.equal(report.mismatchingFields.length, 2);
  assert.equal(report.missingFields.length, 4);
  assert.equal(report.manualReviewFields.length, 0);
  assert.match(report.disclaimer, /does not guarantee claim approval/);
});

test('does not treat two empty values as a match', () => {
  const rows = comparePolicyFields({}, {});
  assert.ok(rows.every((row) => row.status === 'NOT FOUND'));
});

test('normalizes ISO and day-first dates to the same calendar date', () => {
  const rows = comparePolicyFields(
    { dob: '1990-02-03' },
    { dob: { value: '03/02/1990', page: 1 } },
  );
  assert.equal(rows.find((row) => row.key === 'dob').status, 'MATCH');
});

test('normalizes Rs. currency formatting and month-name dates from OCR', () => {
  const extracted = extractPolicyFields([
    {
      pageNumber: 1,
      text: 'Insured Name - Neel Sample\nDate of Birth: 03 Feb 1990\nSum Assured: Rs. 10,00,000/-\nAnnual Premium: INR 12,000.00',
    },
  ]);
  const rows = comparePolicyFields(
    {
      insuredName: 'Neel Sample',
      dob: '1990-02-03',
      sumAssured: '1000000',
      premium: '12000',
    },
    extracted,
  );

  assert.equal(rows.find((row) => row.key === 'insuredName').status, 'MATCH');
  assert.equal(rows.find((row) => row.key === 'dob').status, 'MATCH');
  assert.equal(rows.find((row) => row.key === 'sumAssured').status, 'MATCH');
  assert.equal(rows.find((row) => row.key === 'premium').status, 'MATCH');
});

test('marks uncertain OCR readings and low-confidence pages as NEEDS MANUAL REVIEW', () => {
  const extracted = extractPolicyFields([
    {
      pageNumber: 1,
      source: 'ocr',
      confidence: 62,
      text: 'Insured Name: Neel Sample\nPolicy Number: DEM0-123\nNominee Name: Mira Sample',
      lines: [
        { text: 'Insured Name: Neel Sample', confidence: 62 },
        { text: 'Policy Number: DEM0-123', confidence: 88 },
        { text: 'Nominee Name: Mira Sample', confidence: 92 },
      ],
    },
  ]);

  const rows = comparePolicyFields(
    {
      insuredName: 'Neel Sample',
      policyNumber: 'DEMO-123',
      nomineeName: '',
    },
    extracted,
  );
  const report = buildClaimsTrustReport(rows, {
    pages: [{ pageNumber: 1, source: 'ocr', confidence: 62, text: 'Insured Name: Neel Sample' }],
  });

  assert.equal(rows.find((row) => row.key === 'insuredName').status, 'NEEDS MANUAL REVIEW');
  assert.equal(rows.find((row) => row.key === 'policyNumber').status, 'NEEDS MANUAL REVIEW');
  assert.equal(rows.find((row) => row.key === 'nomineeName').status, 'NEEDS MANUAL REVIEW');
  assert.equal(report.manualReviewFields.length, 3);
  assert.equal(report.overallStatus, 'REVIEW_REQUIRED');
  assert.match(report.ocrWarning, /OCR scan confidence is low/i);
});

test('Case A: produces ALL_MATCHED summary with field descriptions and no-claim disclaimer', () => {
  const sampleFields = {
    insuredName: 'Aarav Sample',
    dob: '1992-08-14',
    nomineeName: 'Kavya Sample',
    nomineeRelationship: 'Spouse',
    policyNumber: 'POL-SAMPLE-001',
    sumAssured: '10000000',
    premium: '15000',
    paymentFrequency: 'Annual',
    policyStartDate: '2024-01-15',
  };
  const extracted = extractPolicyFields([
    {
      pageNumber: 1,
      source: 'pdf-text',
      confidence: 100,
      text: [
        'Insured Name: Aarav Sample',
        'Date of Birth: 14 Aug 1992',
        'Nominee Name: Kavya Sample',
        'Nominee Relationship: Spouse',
        'Policy Number: POL-SAMPLE-001',
        'Sum Assured: Rs. 1,00,00,000/-',
        'Annual Premium: INR 15,000',
        'Payment Frequency: Annual',
        'Policy Start Date: 15/01/2024',
      ].join('\n'),
    },
  ]);

  const rows = comparePolicyFields(sampleFields, extracted);
  const report = buildClaimsTrustReport(rows, { pages: [{ pageNumber: 1, source: 'pdf-text', text: 'all fields' }] });

  assert.equal(report.overallStatus, 'ALL_MATCHED');
  assert.equal(report.summary.matchCount, 9);
  assert.equal(report.summary.mismatchCount, 0);
  assert.match(report.overallTitle, /All 9 entered policy details match/i);
  assert.match(report.overallExplanation, /not represent approval of an insurance claim/i);
  assert.ok(report.fields.every((row) => row.fieldDescription && row.explanation && row.status === 'MATCH'));
});

test('Case B: flags clean PDF mismatches clearly with whyItMatters and practical next steps', () => {
  const extracted = extractPolicyFields([
    {
      pageNumber: 2,
      source: 'pdf-text',
      confidence: 100,
      text: [
        'Nominee Name: Riya Sample',
        'Policy Number: POL-1002',
        'Sum Assured: Rs. 50,00,000',
      ].join('\n'),
    },
  ]);

  const rows = comparePolicyFields(
    {
      nomineeName: 'Kiran Sample',
      policyNumber: 'POL-1001',
      sumAssured: '10000000',
    },
    extracted,
  );
  const report = buildClaimsTrustReport(rows, { pages: [{ pageNumber: 2, source: 'pdf-text', text: 'nominee' }] });

  const nomineeRow = rows.find((r) => r.key === 'nomineeName');
  const policyNoRow = rows.find((r) => r.key === 'policyNumber');
  const saRow = rows.find((r) => r.key === 'sumAssured');

  assert.equal(nomineeRow.status, 'MISMATCH');
  assert.equal(policyNoRow.status, 'MISMATCH');
  assert.equal(saRow.status, 'MISMATCH');
  assert.match(nomineeRow.explanation, /Kiran Sample.*Riya Sample/i);
  assert.match(nomineeRow.nextAction, /Verify the nominee details/i);
  assert.ok(nomineeRow.whyItMatters.length > 20);
  assert.equal(report.overallStatus, 'MISMATCHES_FOUND');
  assert.equal(report.summary.mismatchCount, 3);
});
