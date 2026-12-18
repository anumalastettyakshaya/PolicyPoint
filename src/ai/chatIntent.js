const navigationCue = /\b(?:where|how do i|open|go|take me|navigate|visit|show me|find|book|schedule)\b|(?:कहाँ|कैसे|खोल|जाइए|जाएं|दिखा|ఎక్కడ|ఎలా|తెర|చూపించ|వెళ్ల|చూడ)/i;

const navigationRoutes = [
  {
    path: '/advisors',
    pattern: /\b(?:advisor|adviser|consultation|appointment)\b/i,
    cue: /\b(?:where|open|go|take me|navigate|visit|find|book|schedule)\b|(?:कहाँ|कैसे|खोल|जाइए|जाएं|दिखा|ఎక్కడ|ఎలా|తెర|చూపించ|వెళ్ల|చూడ)/i,
  },
  {
    path: '/claims-check',
    pattern: /\b(?:claim stress test|claims check|claims trust test|verify claim details|claim checker)\b/i,
  },
  {
    path: '/life-events',
    pattern: /\b(?:life.event simulator|simulate a life event)\b/i,
  },
  {
    path: '/recommendations',
    pattern: /\b(?:recommendations?(?: page)?|recommended plans)\b/i,
  },
  {
    path: '/explore',
    pattern: /\b(?:catalogue|catalog|browse plans|explore(?:\s+sample)? plans|all plans)\b|(?:सैंपल|नमूना)\s*प्लान|నమూనా\s*ప్లాన్/i,
  },
  {
    path: '/coverage',
    pattern: /\b(?:coverage results|coverage breakdown|protection gap results)\b/i,
  },
  {
    path: '/assess',
    pattern: /\b(?:assessment|coverage calculator|calculate my cover|calculate coverage|life cover estimate)\b|(?:कवरेज|कवर).{0,12}(?:आकलन|गणना)|(?:నా\s+)?కవరేజ్\s+అంచనా/i,
  },
  {
    path: '/',
    pattern: /\b(?:home page|go home|back to home)\b/i,
  },
];

const staticAppRoutes = new Set(navigationRoutes.map(({ path }) => path));

export function isAllowedNavigationTarget(path) {
  return staticAppRoutes.has(path) || /^\/plans\/[A-Za-z0-9._~-]+$/.test(String(path ?? ''));
}

export function getNavigationTarget(message, { selectedProductId = null } = {}) {
  const text = String(message ?? '').trim();
  if (!text || (!navigationCue.test(text) && !/\b(?:life.event simulator|claims check|claims trust test|claim stress test)\b/i.test(text))) {
    return null;
  }

  for (const route of navigationRoutes) {
    if (!route.pattern.test(text)) continue;
    if (route.cue && !route.cue.test(text)) continue;
    return route.path;
  }

  if (selectedProductId && /\b(?:open|view|show me|go to)\b.{0,30}\b(?:this|selected)\s+(?:plan|policy|product)\b/i.test(text)) {
    return `/plans/${encodeURIComponent(selectedProductId)}`;
  }
  return null;
}

export function classifyChatIntent({
  message,
  selectedProductId = null,
  products = [],
  calculationContext = null,
} = {}) {
  const text = String(message ?? '').trim();
  const navigationTarget = getNavigationTarget(text, { selectedProductId });
  if (navigationTarget) return { intent: 'navigation', route: navigationTarget };

  if (/^(?:hi|hello|hey|good morning|good afternoon|good evening|thanks|thank you|bye|goodbye)[!. ,]*$/i.test(text)) {
    return { intent: 'casual' };
  }

  const asksForCalculation = /\b(?:calculate|run\s+(?:my\s+)?(?:assessment|calculation)|how much cover do i need|what is my (?:hlv|needs approach|protection gap|coverage|(?:monthly|annual)\s+)?premium|what is my (?:hlv|needs approach|protection gap|coverage)|my (?:hlv|protection gap|coverage results?|(?:monthly|annual)\s+)?premium)\b/i.test(text)
    || /(?:என்\s+(?:காப்பீடு|பாதுகாப்பு இடைவெளி)|నా\s+(?:కవరేజ్|ప్రొటెక్షన్ గ్యాప్)|मेरी\s+(?:कवरेज|बीमा राशि|सुरक्षा कमी))/i.test(text);
  if (asksForCalculation) return { intent: 'calculation' };

  const namedProduct = Array.isArray(products) && products.some((product) => {
    const name = String(product.product_name ?? '').trim();
    const id = String(product.product_id ?? '').trim();
    return (name && text.toLowerCase().includes(name.toLowerCase()))
      || (id && text.toLowerCase().includes(id.toLowerCase()));
  });
  const productDetails = /\b(?:features?|benefits?|exclusions?|eligibility|eligible|riders?|claim outcome|policy-specific|product details?|plan details?|premium quote|premium amount|quote for|policy term|cover range|this (?:plan|policy|product)|that (?:plan|policy|product))\b|(?:लाभ|अपवाद|पात्रता|राइडर|इस पॉलिसी|इस प्लान|प्रीमियम राशि|ఈ ప్లాన్|ప్రయోజనాలు|మినహాయింపులు|అర్హత|రైడర్|ప్రీమియం మొత్తం)/i.test(text);
  const generalDefinition = /^\s*(?:what\s+(?:is|does)|define|meaning\s+of|explain)\s+(?:a|an|the)?\s*(?:premium|sum assured|term insurance|whole life|endowment|ulip|rider|hlv|human life value|needs approach)\b/i.test(text)
    || /(?:प्रीमियम|सम एश्योर्ड|टर्म इंश्योरेंस|एचएलवी|ह्यूमन लाइफ|नीड्स अप्रोच).{0,30}(?:क्या है|का मतलब|अर्थ)|(?:ప్రీమియం|సమ్ అష్యూర్డ్|టర్మ్ ఇన్సూరెన్స్|హెచ్ఎల్వి|నీడ్స్ అప్రోచ్).{0,30}(?:అంటే ఏమిటి|అర్థం|ఏమిటి)/i.test(text);
  if (namedProduct || (!generalDefinition && (productDetails || (selectedProductId && /\b(?:cover|policy term|payment option|sum assured)\b/i.test(text))))) {
    return { intent: 'product' };
  }

  if (calculationContext && /\b(?:results?|calculation|coverage|cover|hlv|needs approach|protection gap|recommendation)\b/i.test(text)) {
    return { intent: 'calculation' };
  }
  return { intent: 'general' };
}
