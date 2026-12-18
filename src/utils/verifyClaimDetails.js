/**
 * Compares form details against extracted policy document details (case-sensitive).
 * Trims leading/trailing whitespace while preserving exact letter casing.
 */
export function verifyClaimDetails(formData, docData, fieldMap) {
  const results = [];
  const mismatchedFields = [];
  let matchedCount = 0;

  for (const { key, label } of fieldMap) {
    const entered = String(formData[key] ?? "").trim();
    const extracted = String(docData[key] ?? "").trim();

    const isMatch = entered !== "" && extracted !== "" && entered === extracted;

    if (isMatch) {
      matchedCount++;
    } else {
      mismatchedFields.push({
        field: key,
        label,
        enteredValue: entered || "(empty)",
        documentValue: extracted || "(not found in document)",
      });
    }

    results.push({ field: key, label, isMatch, enteredValue: entered, documentValue: extracted });
  }

  const totalFields = fieldMap.length;
  let status;
  let message;

  if (totalFields === 0) {
    status = "error";
    message = "No fields were provided to verify.";
  } else if (matchedCount === totalFields) {
    status = "all_matched";
    message = "All details match your policy document! Everything looks correct and you can proceed with your claim.";
  } else if (matchedCount === 0) {
    status = "none_matched";
    message = "None of the entered details match the uploaded policy document. Please check your form entries and uploaded document.";
  } else {
    status = "partial_mismatch";
    const labels = mismatchedFields.map((f) => f.label).join(", ");
    message = `Some details do not match your policy document. Please review: ${labels}.`;
  }

  return { status, message, matchedCount, totalFields, mismatchedFields, results };
}
