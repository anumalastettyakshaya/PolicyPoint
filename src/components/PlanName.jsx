import { useTranslation } from "react-i18next";

// Exact full-name dictionary for PolicyPoint's real Supabase products
const PLAN_NAME_MAP = {
  "Saffron Kesaro Loan Cover": {
    te: "సాఫ్రాన్ కేసరో లోన్ కవర్",
    hi: "सैफ्रॉन केसरो लोन कवर",
  },
  "Saffron Kesaro Mini": {
    te: "సాఫ్రాన్ కేసరో మినీ",
    hi: "सैफ्रॉन केसरो मिनी",
  },
  "Saffron Kesaro Return": {
    te: "సాఫ్రాన్ కేసరో రిటర్న్",
    hi: "सैफ्रॉन केसरो रिटर्न",
  },
  "Saffron Kesaro Rising Cover": {
    te: "సాఫ్రాన్ కేసరో రైజింగ్ కవర్",
    hi: "सैफ्रॉन केसरो राइजिंग कवर",
  },
  "Saffron Kesaro Term": {
    te: "సాఫ్రాన్ కేసరో టర్మ్",
    hi: "सैफ्रॉन केसरो टर्म",
  },
  "Saffron Amarvel Guaranteed": {
    te: "సాఫ్రాన్ అమర్‌వేల్ గ్యారంటీడ్",
    hi: "सैफ्रॉन अमरवेल गारंटीड",
  },
};

// Word-level fallback so NO card ever shows half-English, half-Telugu
const TERM_REPLACEMENTS = {
  te: [
    [/\bSaffron\b/gi, "సాఫ్రాన్"],
    [/\bKesaro\b/gi, "కేసరో"],
    [/\bAmarvel\b/gi, "అమర్‌వేల్"],
    [/\bLoan Cover\b/gi, "లోన్ కవర్"],
    [/\bRising Cover\b/gi, "రైజింగ్ కవర్"],
    [/\bGuaranteed\b/gi, "గ్యారంటీడ్"],
    [/\bReturn\b/gi, "రిటర్న్"],
    [/\bMini\b/gi, "మినీ"],
    [/\bCover\b/gi, "కవర్"],
    [/\bLoan\b/gi, "లోన్"],
    [/\bRising\b/gi, "రైజింగ్"],
    [/\bPure Term\b/gi, "ప్యూర్ టర్మ్"],
    [/\bTerm Plan\b/gi, "టర్మ్ ప్లాన్"],
    [/\bLife Insurance\b/gi, "జీవిత బీమా"],
    [/\bLife\b/gi, "జీవిత"],
    [/\bInsurance\b/gi, "బీమా"],
    [/\bPlans\b/gi, "ప్లాన్‌లు"],
    [/\bPlan\b/gi, "ప్లాన్"],
    [/\bTerm\b/gi, "టర్మ్"],
    [/\bProtection\b/gi, "రక్షణ"],
    [/\bProtect\b/gi, "ప్రొటెక్ట్"],
    [/\bSavings\b/gi, "పొదుపు"],
    [/\bSaving\b/gi, "సేవింగ్"],
    [/\bRetirement\b/gi, "పదవీ విరమణ"],
    [/\bPension\b/gi, "పెన్షన్"],
    [/\bChild\b/gi, "పిల్లల"],
    [/\bFamily\b/gi, "కుటుంబ"],
    [/\bSecure\b/gi, "సురక్షిత"],
    [/\bShield\b/gi, "షీల్డ్"],
    [/\bPlus\b/gi, "ప్లస్"],
    [/\bMax\b/gi, "మాక్స్"],
    [/\bSmart\b/gi, "స్మార్ట్"],
    [/\bGold\b/gi, "గోల్డ్"],
    [/\bStar\b/gi, "స్టార్"],
    [/\bCare\b/gi, "కేర్"],
  ],
  hi: [
    [/\bSaffron\b/gi, "सैफ्रॉन"],
    [/\bKesaro\b/gi, "केसरो"],
    [/\bAmarvel\b/gi, "अमरवेल"],
    [/\bLoan Cover\b/gi, "लोन कवर"],
    [/\bRising Cover\b/gi, "राइजिंग कवर"],
    [/\bGuaranteed\b/gi, "गारंटीड"],
    [/\bReturn\b/gi, "रिटर्न"],
    [/\bMini\b/gi, "मिनी"],
    [/\bCover\b/gi, "कवर"],
    [/\bLoan\b/gi, "लोन"],
    [/\bRising\b/gi, "राइजिंग"],
    [/\bPure Term\b/gi, "प्योर टर्म"],
    [/\bTerm Plan\b/gi, "टर्म प्लान"],
    [/\bLife Insurance\b/gi, "जीवन बीमा"],
    [/\bLife\b/gi, "लाइफ"],
    [/\bInsurance\b/gi, "बीमा"],
    [/\bPlans\b/gi, "प्लान"],
    [/\bPlan\b/gi, "प्लान"],
    [/\bTerm\b/gi, "टर्म"],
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
    [/\bSmart\b/gi, "स्मार्ट"],
  ],
};

function getActiveLang(i18nLang) {
  if (typeof document !== "undefined") {
    const match = document.cookie.match(/googtrans=\/[a-z-]+\/([a-z-]+)/i);
    if (match && match[1]) {
      return match[1].slice(0, 2).toLowerCase();
    }
  }
  return (i18nLang || "en").slice(0, 2).toLowerCase();
}

function localizePlanName(name, lang) {
  if (!name || typeof name !== "string") return name;
  const code = getActiveLang(lang);
  if (code === "en") return name;

  const trimmed = name.trim();
  if (PLAN_NAME_MAP[trimmed] && PLAN_NAME_MAP[trimmed][code]) {
    return PLAN_NAME_MAP[trimmed][code];
  }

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
