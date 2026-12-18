export const SUPPORTED_LANGUAGES = Object.freeze([
  { code: 'en', label: 'English', nativeLabel: 'English', bcp47: 'en-IN', geminiName: 'English' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు', bcp47: 'te-IN', geminiName: 'Telugu (తెలుగు)' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', bcp47: 'hi-IN', geminiName: 'Hindi (हिन्दी)' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', bcp47: 'ta-IN', geminiName: 'Tamil (தமிழ்)' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', bcp47: 'kn-IN', geminiName: 'Kannada (ಕನ್ನಡ)' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी', bcp47: 'mr-IN', geminiName: 'Marathi (मराठी)' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা', bcp47: 'bn-IN', geminiName: 'Bengali (বাংলা)' },
]);

const CODE_SET = new Set(SUPPORTED_LANGUAGES.map((l) => l.code));

export function getLanguageMeta(code = 'en') {
  return SUPPORTED_LANGUAGES.find((item) => item.code === code) ?? SUPPORTED_LANGUAGES[0];
}

export function detectSystemDefaultLanguage() {
  try {
    const raw = (typeof navigator !== 'undefined' && (navigator.language || navigator.languages?.[0])) || 'en-IN';
    const short = String(raw).split(/[-_]/)[0].toLowerCase();
    return CODE_SET.has(short) ? short : 'en';
  } catch {
    return 'en';
  }
}

const SCRIPT_PATTERNS = [
  { code: 'te', regex: /[\u0C00-\u0C7F]/ },
  { code: 'ta', regex: /[\u0B80-\u0BFF]/ },
  { code: 'kn', regex: /[\u0C80-\u0CFF]/ },
  { code: 'bn', regex: /[\u0980-\u09FF]/ },
  // Devanagari is shared between Hindi and Marathi; check Marathi cues first
  { code: 'mr', regex: /[\u0900-\u097F]/, clue: /\b(?:माझे|आहे|रुपये|वार्षिक|खर्च|विमा|मराठी)\b|माझं|माझ्या/i },
  { code: 'hi', regex: /[\u0900-\u097F]/ },
];

const ROMANIZED_TE_REGEX = /\b(?:nenu|naa|vayasu|lakshalu|koti|aadayam|kharchu|kharchulu|kutumbam|bima|cheppandi|telugu|avunu|kaadu|kadu|iddaru|mugguru|nelaku|samvatsaram|pelli|pillalu)\b/i;
const ROMANIZED_HI_REGEX = /\b(?:mera|meri|mere|umr|umar|kamai|kharcha|mahine|mahina|saal|parivar|bima|karz|bachat|haan|nahi|nahin|hindi|samjhao|batao|kitna|kitne|do log|mata pita)\b/i;

export function detectLanguageFromText(text, currentLang = 'en') {
  const input = String(text ?? '').trim();
  const safeCurrent = CODE_SET.has(currentLang) ? currentLang : 'en';
  if (!input) return { code: safeCurrent, switched: false };

  // 1. Explicit language switch command
  if (/\b(?:in|speak|switch to|use|explain in|cheppandi|lo)\s+(?:telugu|తెలుగు)\b|తెలుగులో/i.test(input)) {
    return { code: 'te', switched: safeCurrent !== 'te' };
  }
  if (/\b(?:in|speak|switch to|use|explain in|me|mein)\s+(?:hindi|हिन्दी|हिंदी)\b|हिंदी\s*में|हिन्दी\s*में/i.test(input)) {
    return { code: 'hi', switched: safeCurrent !== 'hi' };
  }
  if (/\b(?:in|speak|switch to|use|explain in)\s+(?:tamil|தமிழ்)\b/i.test(input)) {
    return { code: 'ta', switched: safeCurrent !== 'ta' };
  }
  if (/\b(?:in|speak|switch to|use|explain in)\s+(?:kannada|ಕನ್ನಡ)\b/i.test(input)) {
    return { code: 'kn', switched: safeCurrent !== 'kn' };
  }
  if (/\b(?:in|speak|switch to|use|explain in)\s+(?:marathi|मराठी)\b/i.test(input)) {
    return { code: 'mr', switched: safeCurrent !== 'mr' };
  }
  if (/\b(?:in|speak|switch to|use|explain in)\s+(?:bengali|bangla|বাংলা)\b/i.test(input)) {
    return { code: 'bn', switched: safeCurrent !== 'bn' };
  }
  if (/\b(?:in|speak|switch to|use|explain in)\s+english\b|\benglish\s+(?:please|lo|me|mein)\b/i.test(input)) {
    return { code: 'en', switched: safeCurrent !== 'en' };
  }

  // 2. Native script detection
  for (const entry of SCRIPT_PATTERNS) {
    if (entry.regex.test(input)) {
      if (entry.clue && !entry.clue.test(input)) continue;
      return { code: entry.code, switched: safeCurrent !== entry.code };
    }
  }

  // 3. Strong Romanized Telugu / Hindi cues (requires >=1 clear indicator without switching short "no"/"yes")
  if (ROMANIZED_TE_REGEX.test(input)) {
    return { code: 'te', switched: safeCurrent !== 'te' };
  }
  if (ROMANIZED_HI_REGEX.test(input)) {
    return { code: 'hi', switched: safeCurrent !== 'hi' };
  }

  return { code: safeCurrent, switched: false };
}

export function normalizeMultilingualInput(text = '') {
  // Normalize Indic digits (Telugu/Devanagari/Tamil/Kannada/Bengali) to ASCII digits cleanly
  const indicZeroOffsets = [0x0966, 0x09E6, 0x0C66, 0x0CE6, 0x0BE6];
  let out = String(text ?? '');
  for (const base of indicZeroOffsets) {
    for (let d = 0; d <= 9; d += 1) {
      const ch = String.fromCharCode(base + d);
      if (out.includes(ch)) out = out.replaceAll(ch, String(d));
    }
  }
  return out;
}

const MESSAGES = {
  en: {
    greeting: 'Hi! I am Ask Bimu. Ask me about sample insurance plans, simple meanings of insurance terms, or share your age, income, dependants, and expenses to fill your assessment form automatically.',
    closing: 'You’re welcome! Let me know anytime if you want to check a plan, update a detail on your assessment, or explain your results.',
    askProtectionVsSavings: (age) => `${age ? `At age ${age}, I can help narrow down the sample plans. ` : 'Certainly! '}Are you mainly looking for financial protection (supporting family if something happens), long-term savings, or both?`,
    askDependants: 'Understood! Do you have any dependants who rely on your income (for example, parents, spouse, or children)?',
    askIncome: 'Thanks! What is your approximate annual income?',
    askGender: 'What is your gender (Male or Female)? Official sample premium rates use this.',
    askAge: 'How old are you (18–99 years)?',
    askAnnualIncome: 'What is your approximate annual income (enter 0 if currently not earning)?',
    askExpenses: 'About how much are your monthly household expenses?',
    askDependantCount: 'How many people depend on your income (for example, 0, 1, or 2)?',
    askSmoker: 'Do you smoke or use tobacco (yes or no)?',
    updatedHeading: 'I updated your "Tell Us About Your Family & Goals" form with these details for you to review:',
    stillRequired: (labels) => `Still needed to auto-calculate (${labels.join(', ')}):`,
    calcCompleteHeading: 'Your assessment form is filled and your live calculation results are now displayed on the page:',
    optionalPrompt: 'Optional details (existing life cover, outstanding loans, usable savings, or monthly premium budget) were not required to calculate, so I didn’t wait — share any of those or a correction anytime and I will update your results automatically.',
    switchNotice: 'Language switched to English. How can I help you today?',
  },
  te: {
    greeting: 'నమస్కారం! నేను Ask Bimu. మీరు బీమా ప్లాన్‌లు, సులభమైన బీమా పదాల అర్థాలు అడగవచ్చు లేదా మీ వయస్సు, ఆదాయం, కుటుంబ సభ్యులు మరియు ఖర్చులు చెబితే నేను మీ అసెస్‌మెంట్ ఫారమ్‌ను ఆటోమేటిక్‌గా నింపుతాను.',
    closing: 'ధన్యవాదాలు! ప్లాన్‌ల గురించి ఇంకేమైనా సందేహాలు ఉన్నా లేదా మీ ఫారమ్ వివరాలు మార్చాలన్నా ఎప్పుడైనా అడగండి.',
    askProtectionVsSavings: (age) => `${age ? `${age} ఏళ్ల వయస్సులో ` : ''}మీరు ప్రధానంగా కుటుంబానికి ఆర్థిక రక్షణ (Protection), దీర్ఘకాల పొదుపు (Savings), లేదా రెండూ కావాలనుకుంటున్నారా?`,
    askDependants: 'సరే అండి! మీ ఆదాయంపై ఆధారపడే కుటుంబ సభ్యులు (తల్లిదండ్రులు, జీవిత భాగస్వామి లేదా పిల్లలు) ఉన్నారా?',
    askIncome: 'ధన్యవాదాలు! మీ సంవత్సర ఆదాయం (Annual income) సుమారుగా ఎంత ఉంటుంది?',
    askGender: 'మీ లింగం (Male / పురుషుడు లేదా Female / స్త్రీ) చెప్పండి. ప్రీమియం రేట్లు దీనిపై ఆధారపడతాయి.',
    askAge: 'మీ వయస్సు ఎంత (18 నుండి 99 సంవత్సరాలు)?',
    askAnnualIncome: 'మీ సంవత్సర ఆదాయం సుమారు ఎంత? (ఆదాయం లేకపోతే 0 అని చెప్పండి)',
    askExpenses: 'మీ నెలవారీ కుటుంబ ఖర్చులు (Monthly expenses) సుమారు ఎంత ఉంటాయి?',
    askDependantCount: 'మీ ఆదాయంపై ఎంతమంది ఆధారపడుతున్నారు? (ఉదాహరణకు: 0, 1, లేదా 2)',
    askSmoker: 'మీరు ధూమపానం లేదా పొగాకు ఉపయోగిస్తారా (అవును / కాదు)?',
    updatedHeading: 'మీ "Tell Us About Your Family & Goals" ఫారమ్‌లో ఈ వివరాలను నింపాను — ఒకసారి పరిశీలించండి:',
    stillRequired: (labels) => `లెక్కలు వేయడానికి ఇంకా అవసరమైన వివరాలు (${labels.join(', ')}):`,
    calcCompleteHeading: 'మీ అసెస్‌మెంట్ ఫారమ్ పూర్తయింది మరియు మీ లైవ్ కవరేజ్ ఫలితాలు పేజీలో చూపించబడ్డాయి:',
    optionalPrompt: 'ఇవి ఐచ్ఛిక వివరాలు (Optional): మీకు ఇప్పటికే ఉన్న లైఫ్ కవర్, లోన్లు, పొదుపు లేదా నెలవారీ ప్రీమియం బడ్జెట్ ఉంటే చెప్పండి — నేను వెంటనే ఫలితాలను అప్‌డేట్ చేస్తాను.',
    switchNotice: 'భాషను తెలుగుకు మార్చాను. మీరు తెలుగులో లేదా ఇంగ్లీష్‌లో టైప్ చేయవచ్చు లేదా మాట్లాడవచ్చు!',
  },
  hi: {
    greeting: 'नमस्ते! मैं Ask Bimu हूँ। आप मुझसे सैंपल बीमा प्लान और आसान शब्दों में उनके नियम पूछ सकते हैं, या अपनी उम्र, सालाना आय, परिवार और महीने का खर्च बताकर अपना फॉर्म अपने-आप भरवा सकते हैं।',
    closing: 'धन्यवाद! यदि आपको किसी प्लान के बारे में पूछना हो या अपनी जानकारी बदलनी हो, तो बेझिझक बताएं।',
    askProtectionVsSavings: (age) => `${age ? `${age} साल की उम्र में ` : ''}क्या आप मुख्य रूप से परिवार की आर्थिक सुरक्षा (Protection), लंबी बचत (Savings), या दोनों चाहते हैं?`,
    askDependants: 'समझ गया! क्या आपके परिवार में कोई सदस्य (माता-पिता, जीवनसाथी या बच्चे) आपकी आय पर निर्भर हैं?',
    askIncome: 'धन्यवाद! आपकी अनुमानित सालाना आय (Annual income) कितनी है?',
    askGender: 'कृपया अपना लिंग बताएं (Male / पुरुष या Female / महिला)। सैंपल प्रीमियम दरों के लिए यह आवश्यक है।',
    askAge: 'आपकी उम्र कितनी है (18 से 99 वर्ष)?',
    askAnnualIncome: 'आपकी अनुमानित सालाना आय कितनी है (यदि आय नहीं है तो 0 लिखें)?',
    askExpenses: 'आपके घर का मासिक खर्च (Monthly expenses) लगभग कितना है?',
    askDependantCount: 'आपकी कमाई पर कितने लोग निर्भर हैं (जैसे 0, 1, या 2)?',
    askSmoker: 'क्या आप धूम्रपान या तंबाकू का उपयोग करते हैं (हाँ / नहीं)?',
    updatedHeading: 'मैंने आपके "Tell Us About Your Family & Goals" फॉर्म में ये विवरण भर दिए हैं (आप जांच सकते हैं):',
    stillRequired: (labels) => `रिज़ल्ट निकालने के लिए अभी ये ज़रूरी जानकारी बाकी है (${labels.join(', ')}):`,
    calcCompleteHeading: 'आपका फॉर्म भर गया है और आपके लाइव कवरेज रिज़ल्ट पेज पर दिखा दिए गए हैं:',
    optionalPrompt: 'वैकल्पिक (Optional): यदि आपके पास पहले से कोई बीमा कवर, लोन, बचत या मासिक बजट है, तो बताएं — मैं रिज़ल्ट तुरंत अपडेट कर दूँगा।',
    switchNotice: 'भाषा हिन्दी में बदल दी गई है। आप हिन्दी या अंग्रेज़ी में लिख या बोल सकते हैं!',
  },
};

export function getLocalizedCopy(lang = 'en') {
  return MESSAGES[lang] ?? MESSAGES.en;
}

const MULTILINGUAL_GLOSSARY_HINTS = [
  [/టర్మ్|టెర్మ్|टर्म|मीयादी|కాలపరిమితి/i, 'term life insurance'],
  [/హోల్\s*లైఫ్|సంపూర్ణ జీవిత|संपूर्ण जीवन|होल लाइफ/i, 'whole life'],
  [/ఎండోమెంట్|एंडोमेंट/i, 'endowment'],
  [/యూలిప్|యూనిట్ లింక్డ్|यूलिप|फंड|ఫండ్స్/i, 'ulip funds charges'],
  [/ప్రీమియం|प्रीमियम|किस्त/i, 'premium'],
  [/సమ్ అష్యూర్డ్|హామీ మొత్తం|बीमा राशि|सम एश्योर्ड/i, 'sum assured'],
  [/రైడర్|రైడర్లు|राइडर/i, 'rider riders'],
  [/నామినీ|నెరవేర్చు|नॉमिनी/i, 'nominee'],
  [/క్లెయిమ్|దావా|क्लेम/i, 'claim'],
  [/మినహాయింపు|एक्सक्लूजन|అపవాదులు/i, 'exclusions'],
  [/డెత్ బెనిఫిట్|మరణ ప్రయోజనం|मृत्यु लाभ/i, 'death benefit'],
  [/మెచ్యూరిటీ|परिपक्वता/i, 'maturity benefit'],
  [/సరెండర్|లాక్.?ఇన్|सरेंडर|लॉक.?इन/i, 'surrender lock in'],
  [/బోనస్|बोनस/i, 'bonus'],
  [/హ్యూమన్ లైఫ్|మానవ జీవిత విలువ|मानव जीवन मूल्य|hlv/i, 'human life value hlv'],
  [/నీడ్స్ అప్రోచ్|जरूरत|अवश्यकता/i, 'needs approach'],
  [/అర్హత|పాత్రత|योग्यता|पात्रता/i, 'eligibility'],
  [/సలహాదారు|సలహాదారులు|सलाहकार|अडवाइज़र/i, 'advisor advisors consultation'],
  [/ప్లాన్|పథకం|పథకాలు|प्लान|योजना|బీమా|बीमा/i, 'plans insurance'],
];

export function expandMultilingualSearchTerms(question = '') {
  const raw = String(question ?? '').trim();
  const hints = [];
  for (const [pattern, english] of MULTILINGUAL_GLOSSARY_HINTS) {
    if (pattern.test(raw)) hints.push(english);
  }
  return hints.length ? `${raw} (${hints.join(' ')})` : raw;
}

export function isPureLanguageSwitchRequest(question = '') {
  const cleaned = String(question ?? '').trim();
  if (cleaned.length > 60) return false;
  return /^(?:please\s+)?(?:speak|talk|reply|switch|change|use|respond|explain)?\s*(?:to|in)?\s*(?:telugu|తెలుగు|తెలుగులో|hindi|हिन्दी|हिंदी|हिंदी में|हिन्दी में|tamil|தமிழ்|kannada|ಕನ್ನಡ|marathi|मराठी|bengali|বাংলা|english)(?:\s+(?:please|lo|cheppandi|me|mein|bolo))?[!. ?]*$/i.test(cleaned);
}

const LOCALIZED_GLOSSARY = {
  te: {
    'sum assured': 'సమ్ అష్యూర్డ్ (Sum Assured) అంటే: పాలసీ అమలులో ఉన్నప్పుడు పాలసీదారునికి ఏదైనా జరిగితే, బీమా కంపెనీ కుటుంబానికి/నామినీకి చెల్లించే హామీ మొత్తం (పాలసీ షరతులకు లోబడి).',
    'human life value': 'హ్యూమన్ లైఫ్ వాల్యూ (HLV) అంటే: మీరు పనిచేసే సంవత్సరాల్లో మీ కుటుంబానికి అందించే ఆదాయాన్ని బట్టి మీకు ఎంత బీమా రక్షణ అవసరమో లెక్కించే సులభమైన అంచనా.',
    'needs approach': 'నీడ్స్ అప్రోచ్ (Needs Approach) అంటే: మీ కుటుంబ నెలవారీ ఖర్చులు, అప్పులు మరియు భవిష్యత్ లక్ష్యాలను కూడి, అందులో మీ వద్ద ఉన్న పొదుపు మరియు పాత బీమాను తీసివేసి అవసరమైన కవర్‌ను లెక్కించే పద్ధతి.',
    'term insurance': 'టర్మ్ ఇన్సూరెన్స్ (Term Insurance) అంటే: తక్కువ ప్రీమియంతో మీ కుటుంబానికి పెద్ద మొత్తంలో రక్షణ (Sum Assured) ఇచ్చే ప్యూర్ ప్రొటెక్షన్ ప్లాన్.',
    premium: 'ప్రీమియం (Premium) అంటే: మీ బీమా పాలసీని కొనసాగించడానికి మీరు నెలవారీగా లేదా సంవత్సరానికి చెల్లించే మొత్తం. ఖచ్చితమైన ప్రీమియం అధికారిక రేటు పట్టిక నుంచే వస్తుంది.',
  },
  hi: {
    'sum assured': 'सम एश्योर्ड (Sum Assured) का मतलब है: पॉलिसी चालू रहते हुए मृत्यु होने पर बीमा कंपनी आपके परिवार (नॉमिनी) को जो तय राशि देने का वादा करती है (पॉलिसी शर्तों के अनुसार)।',
    'human life value': 'ह्यूमन लाइफ वैल्यू (HLV) का मतलब है: आपकी कमाई के बाकी वर्षों के आधार पर आपके परिवार को आर्थिक सुरक्षा देने के लिए कितने बीमा कवर की ज़रूरत है, इसका अनुमान।',
    'needs approach': 'नीड्स अप्रोच (Needs Approach) में परिवार के मासिक खर्च, कर्ज़ और भविष्य के लक्ष्यों को जोड़ा जाता है, और फिर मौजूदा बचत व बीमा को घटाकर ज़रूरी कवर निकाला जाता है।',
    'term insurance': 'टर्म इंश्योरेंस (Term Insurance) एक शुद्ध सुरक्षा प्लान है जो कम प्रीमियम में आपके परिवार के लिए बड़ा बीमा कवर देता है।',
    premium: 'प्रीमियम (Premium) वह राशि है जो आप पॉलिसी चालू रखने के लिए हर महीने या साल भर में चुकाते हैं। सटीक प्रीमियम आधिकारिक रेट टेबल से ही तय होता है।',
  },
};

export function getLocalizedGlossaryExplanation(term = '', lang = 'en') {
  const table = LOCALIZED_GLOSSARY[lang];
  if (!table) return null;
  const lower = String(term ?? '').toLowerCase();
  for (const [key, text] of Object.entries(table)) {
    if (lower.includes(key)) return text;
  }
  return null;
}
