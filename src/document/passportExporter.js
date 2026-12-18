function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function downloadPassportJson(passport) {
  const payload = JSON.stringify(passport, null, 2);
  const blob = new Blob([payload], { type: "application/json;charset=utf-8" });
  triggerDownload(blob, `protection-passport-${passport.passportId}.json`);
}

export function formatPassportMarkdown(passport) {
  const { personal, health, lifestyle, sharedGrants } = passport;
  const grantsLines =
    sharedGrants.length > 0
      ? sharedGrants
          .map(
            (g) =>
              `- **${g.insurerName}** (${g.scope}) — ${
                g.active ? "Active" : "Expired"
              } | Granted: ${g.grantedAt} | Expires: ${g.expiresAt}`
          )
          .join("\n")
      : "- None";

  return [
    `# Protection Passport`,
    ``,
    `- **Passport ID:** ${passport.passportId}`,
    `- **Schema Version:** ${passport.version}`,
    `- **Last Updated:** ${passport.lastUpdatedIso}`,
    `- **Control:** Owner-controlled, insurer-neutral reusable underwriting record`,
    ``,
    `## Personal Details`,
    `- **Full Name:** ${personal.fullName}`,
    `- **Date of Birth:** ${personal.dateOfBirth}`,
    `- **Gender:** ${personal.gender}`,
    `- **Email:** ${personal.email}`,
    `- **Phone:** ${personal.phone}`,
    `- **Location:** ${personal.cityCountry}`,
    `- **Citizenship / Residency:** ${personal.citizenshipOrResidency}`,
    ``,
    `## Health Underwriting Answers`,
    `- **Height / Weight:** ${health.heightCm} cm / ${health.weightKg} kg`,
    `- **Blood Group:** ${health.bloodGroup}`,
    `- **Pre-existing Conditions:** ${health.preExistingConditions.join(", ")}`,
    `- **Medications:** ${health.medications.join(", ")}`,
    `- **Surgeries (Last 5 Years):** ${health.surgeriesLast5Years.join(", ")}`,
    `- **Family History Notes:** ${health.familyHistoryNotes}`,
    ``,
    `## Lifestyle Underwriting Answers`,
    `- **Smoking Status:** ${lifestyle.smokingStatus}`,
    `- **Alcohol Frequency:** ${lifestyle.alcoholFrequency}`,
    `- **Exercise:** ${lifestyle.exerciseDaysPerWeek} days/week`,
    `- **Occupation:** ${lifestyle.occupation}`,
    `- **Hazardous Activities:** ${lifestyle.hazardousActivities.join(", ")}`,
    ``,
    `## Insurer Access Grants`,
    grantsLines,
    ``,
  ].join("\n");
}

export function downloadPassportMarkdown(passport) {
  const md = formatPassportMarkdown(passport);
  const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
  triggerDownload(blob, `protection-passport-${passport.passportId}.md`);
}

export function printPassportAsPdf(passport) {
  const win = window.open("", "_blank", "noopener,noreferrer,width=820,height=900");
  if (!win) return;

  const { personal, health, lifestyle } = passport;
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Protection Passport — ${personal.fullName}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #111827; margin: 32px; line-height: 1.5; }
    h1 { margin: 0 0 4px; font-size: 24px; }
    .meta { color: #4b5563; font-size: 13px; margin-bottom: 24px; }
    h2 { font-size: 15px; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px; margin-top: 24px; }
    dl { display: grid; grid-template-columns: 220px 1fr; gap: 8px 16px; }
    dt { font-weight: 600; color: #374151; }
    dd { margin: 0; }
  </style>
</head>
<body>
  <h1>Protection Passport</h1>
  <div class="meta">ID: ${passport.passportId} • Version ${passport.version} • Insurer-Neutral Portable Record</div>

  <h2>Personal Details</h2>
  <dl>
    <dt>Full Name</dt><dd>${personal.fullName}</dd>
    <dt>Date of Birth</dt><dd>${personal.dateOfBirth}</dd>
    <dt>Gender</dt><dd>${personal.gender}</dd>
    <dt>Email</dt><dd>${personal.email}</dd>
    <dt>Phone</dt><dd>${personal.phone}</dd>
    <dt>Location</dt><dd>${personal.cityCountry}</dd>
    <dt>Citizenship / Residency</dt><dd>${personal.citizenshipOrResidency}</dd>
  </dl>

  <h2>Health Answers</h2>
  <dl>
    <dt>Height / Weight</dt><dd>${health.heightCm} cm / ${health.weightKg} kg</dd>
    <dt>Blood Group</dt><dd>${health.bloodGroup}</dd>
    <dt>Pre-existing Conditions</dt><dd>${health.preExistingConditions.join(", ")}</dd>
    <dt>Medications</dt><dd>${health.medications.join(", ")}</dd>
    <dt>Surgeries (5 yrs)</dt><dd>${health.surgeriesLast5Years.join(", ")}</dd>
    <dt>Family History</dt><dd>${health.familyHistoryNotes}</dd>
  </dl>

  <h2>Lifestyle Answers</h2>
  <dl>
    <dt>Smoking Status</dt><dd>${lifestyle.smokingStatus}</dd>
    <dt>Alcohol Frequency</dt><dd>${lifestyle.alcoholFrequency}</dd>
    <dt>Exercise</dt><dd>${lifestyle.exerciseDaysPerWeek} days/week</dd>
    <dt>Occupation</dt><dd>${lifestyle.occupation}</dd>
    <dt>Hazardous Activities</dt><dd>${lifestyle.hazardousActivities.join(", ")}</dd>
  </dl>
</body>
</html>`;

  win.document.write(html);
  win.document.close();
  win.focus();
  win.print();
}