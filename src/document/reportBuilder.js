import { COMPARISON_STATUSES } from './documentComparator.js';

export function buildClaimsTrustReport(fields, { pages = [] } = {}) {
  const pageList = Array.isArray(pages) ? pages : [];
  const totalExtractedChars = pageList.reduce((sum, page) => {
    const text = typeof page === 'string' ? page : page?.text ?? '';
    return sum + text.trim().length;
  }, 0);
  const ocrPages = pageList.filter((page) => typeof page === 'object' && page?.source === 'ocr' && typeof page.confidence === 'number');
  const avgOcrConfidence = ocrPages.length > 0
    ? Math.round(ocrPages.reduce((sum, page) => sum + page.confidence, 0) / ocrPages.length)
    : null;

  let ocrWarning = null;
  if (pageList.length > 0 && totalExtractedChars === 0) {
    ocrWarning = 'No readable text could be extracted from this document. Verify every field manually against the original policy.';
  } else if (avgOcrConfidence != null && avgOcrConfidence < 70) {
    ocrWarning = `OCR scan confidence is low (${avgOcrConfidence}%). Uncertain fields are marked NEEDS MANUAL REVIEW rather than treated as definite mismatches.`;
  }

  const matchingFields = fields.filter((row) => row.status === COMPARISON_STATUSES.MATCH);
  const mismatchingFields = fields.filter((row) => row.status === COMPARISON_STATUSES.MISMATCH);
  const missingFields = fields.filter((row) => row.status === COMPARISON_STATUSES.NOT_FOUND);
  const manualReviewFields = fields.filter((row) => row.status === COMPARISON_STATUSES.NEEDS_MANUAL_REVIEW);

  let overallStatus;
  let overallTitle;
  let overallExplanation;

  if (fields.length > 0 && matchingFields.length === fields.length) {
    overallStatus = 'ALL_MATCHED';
    overallTitle = `All ${fields.length} entered policy details match your policy document!`;
    overallExplanation = `All ${fields.length} entered policy details match the uploaded document exactly (case-sensitive). Everything looks consistent and you can proceed with your claim using these details. Note: this confirms document consistency only and does not represent approval of an insurance claim.`;
  } else if (fields.length > 0 && matchingFields.length === 0 && mismatchingFields.length > 0) {
    overallStatus = 'MISMATCHES_FOUND';
    overallTitle = 'None of the entered details match the uploaded document.';
    overallExplanation = 'None of the values you entered matched the uploaded policy document (case-sensitive). Please double-check every form entry and make sure you uploaded the correct policy document.';
  } else if (mismatchingFields.length > 0) {
    overallStatus = 'MISMATCHES_FOUND';
    const mismatchList = mismatchingFields.map((row) => row.field).join(', ');
    const reviewExtra = manualReviewFields.length > 0 || missingFields.length > 0
      ? ` Additionally, ${manualReviewFields.length} field(s) need manual review and ${missingFields.length} field(s) were not found in the extracted text.`
      : '';
    overallTitle = `Some details do not match: ${mismatchList}.`;
    overallExplanation = `The following fields did not match the uploaded document (case-sensitive): ${mismatchList}. Review each mismatch below to fix discrepancies before filing your claim.${reviewExtra}`;
  } else {
    overallStatus = 'REVIEW_REQUIRED';
    overallTitle = 'Manual document review needed for unverified fields.';
    overallExplanation = `No confirmed mismatches were detected among the ${matchingFields.length} matched field(s), but ${manualReviewFields.length} field(s) require manual review and ${missingFields.length} field(s) could not be found in the extracted text. Please check the original document manually rather than assuming unverified fields are correct.`;
  }

  return {
    fields,
    matchingFields,
    mismatchingFields,
    missingFields,
    manualReviewFields,
    overallStatus,
    overallTitle,
    overallExplanation,
    summary: {
      total: fields.length,
      matchCount: matchingFields.length,
      mismatchCount: mismatchingFields.length,
      notFoundCount: missingFields.length,
      manualReviewCount: manualReviewFields.length,
      ...(avgOcrConfidence != null ? { avgOcrConfidence } : {}),
    },
    ...(ocrWarning ? { ocrWarning } : {}),
    disclaimer: 'This is a document consistency check only; it does not guarantee claim approval or replace insurer verification.',
  };
}
