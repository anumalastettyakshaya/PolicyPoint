import { useTranslation } from "react-i18next";

// Add/adjust any exact plan names from your Supabase catalog here
const PLAN_NAME_MAP = {
  "Saral Jeevan Bima": {
    te: "సరళ్ జీవన్ బీమా",
    hi: "सरल जीवन बीमा",
  },
  "Pure Term Plan": {
    te: "ప్యూర్ టర్మ్ ప్లాన్",
    hi: "प्योर टर्म प्लान",
  },
  "Term Insurance Plan": {
    te: "టర్మ్ బీమా ప్లాన్",
    hi: "टर्म बीमा प्लान",
  },
  "Whole Life Plan": {
    te: "పూర్తి జీవిత బీమా ప్లాన్",
    hi: "होल लाइफ प्लान",
  },
  "Endowment Plan": {
    te: "ఎండోమెంట్ ప్లాన్",
    hi: "एंडोमेंट प्लान",
  },
  "Money Back Plan": {
    te: "మనీ బ్యాక్ ప్లాన్",
    hi: "मनी बैक प्लान",
  },
  "Child Plan": {
    te: "పిల్లల బీమా ప్లాన్",
    hi: "चाइल्ड प्लान",
  },
  "Retirement Plan": {
    te: "పదవీ విరమణ ప్లాన్",
    hi: "रिटायरमेंट प्लान",
  },
  "ULIP": {
    te: "యులిప్ (ULIP)",
    hi: "यूलिप (ULIP)",
  },
  "Life Insurance Plan": {
    te: "జీవిత బీమా ప్లాన్",
    hi: "जीवन बीमा प्लान",
  },
};

// Lightweight fallback for common English insurance words in dynamic Supabase names
const TERM_REPLACEMENTS = {
  te: [
    [/\bPure Term\b/gi, "ప్యూర్ టర్మ్"],
    [/\bTerm Plan\b/gi, "టర్మ్ ప్లాన్"],
    [/\bLife Insurance\b/gi, "జీవిత బీమా"],
    [/\bInsurance\b/gi, "బీమా"],
    [/\bPlans\b/gi, "ప్లాన్‌లు"],
    [/\bPlan\b/gi, "ప్లాన్"],
    [/\bProtection\b/gi, "రక్షణ"],
    [/\bSavings\b/gi, "పొదుపు"],
    [/\bRetirement\b/gi, "పదవీ విరమణ"],
    [/\bPension\b/gi, "పెన్షన్"],
    [/\bChild\b/gi, "పిల్లల"],
    [/\bFamily\b/gi, "కుటుంబ"],
    [/\bSecure\b/gi, "సురక్షిత"],
    [/\bShield\b/gi, "షీల్డ్"],
    [/\bPlus\b/gi, "ప్లస్"],
    [/\bMax\b/gi, "మాక్స్"],
  ],
  hi: [
    [/\bPure Term\b/gi, "प्योर टर्म"],
    [/\bTerm Plan\b/gi, "टर्म प्लान"],
    [/\bLife Insurance\b/gi, "जीवन बीमा"],
    [/\bInsurance\b/gi, "बीमा"],
    [/\bPlans\b/gi, "प्लान"],
    [/\bPlan\b/gi, "प्लान"],
    [/\bProtection\b/gi, "सुरक्षा"],
    [/\bSavings\b/gi, "बचत"],
    [/\bRetirement\b/gi, "रिटायरमेंट"],
    [/\bPension\b/gi, "पेंशन"],
    [/\bChild\b/gi, "चाइल्ड"],
    [/\bFamily\b/gi, "परिवार"],
    [/\bSecure\b/gi, "सुरक्षित"],
    [/\bShield\b/gi, "शील्ड"],
    [/\bPlus\b/gi, "प्लस"],
    [/\bMax\b/gi, "मैक्स"],
  ],
};

function localizePlanName(name, lang) {
  if (!name || typeof name !== "string") return name;
  const code = (lang || "en").slice(0, 2).toLowerCase();
  if (code === "en") return name;

  const trimmed = name.trim();
  if (PLAN_NAME_MAP[trimmed] && PLAN_NAME_MAP[trimmed][code]) {
    return PLAN_NAME_MAP[trimmed][code];
  }

  // Try exact partial word replacement for names coming dynamically from Supabase
  let result = trimmed;
  const rules = TERM_REPLACEMENTS[code] || [];
  for (const [regex, replacement] of rules) {
    result = result.replace(regex, replacement);
  }
  return result;
}

export default function PlanName({ name, className = "" }) {
  const { i18n } = useTranslation();
  const display = localizePlanName(name, i18n.language);

  return (
    <span translate="no" className={`notranslate ${className}`}>
      {display}
    </span>
  );
}
