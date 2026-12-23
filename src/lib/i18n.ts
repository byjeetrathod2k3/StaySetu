export type SupportedLocale = "en" | "gu" | "hi";

export const LOCALE_LABELS: Record<SupportedLocale, string> = {
  en: "English",
  gu: "ગુજરાતી",
  hi: "हिन्दी",
};

export const DICTIONARY: Record<
  SupportedLocale,
  {
    tagline: string;
    heroTitle: string;
    heroSubtitle: string;
    searchPlaceholder: string;
    searchBtn: string;
    exploreStays: string;
    mapSearch: string;
    roommates: string;
    tools: string;
    guides: string;
    listFree: string;
    signIn: string;
    zeroBrokerage: string;
    compare: string;
    saved: string;
    localitiesTitle: string;
    costCalculator: string;
    localityCompare: string;
    checklists: string;
  }
> = {
  en: {
    tagline: "Find your space. Find your people.",
    heroTitle:
      "Find PGs, hostels & compatible roommates in Ahmedabad — directly.",
    heroSubtitle:
      "StaySetu connects students, working professionals, and property owners with transparent per-bed pricing, honest house rules, and zero brokerage.",
    searchPlaceholder:
      "Search locality, college, metro or PIN (e.g. Navrangpura, નવરંગપુરા, 380009)",
    searchBtn: "Search",
    exploreStays: "Explore Stays",
    mapSearch: "Map Search",
    roommates: "Roommates",
    tools: "Tools",
    guides: "Guides",
    listFree: "List Free",
    signIn: "Sign in",
    zeroBrokerage: "Ahmedabad · Zero Brokerage",
    compare: "Compare",
    saved: "Saved",
    localitiesTitle: "Popular Ahmedabad Neighbourhoods",
    costCalculator: "Monthly Cost Calculator",
    localityCompare: "Compare Localities",
    checklists: "Moving & PG Checklists",
  },
  gu: {
    tagline: "તમારી જગ્યા શોધો. તમારા લોકો શોધો.",
    heroTitle:
      "અમદાવાદમાં PG, હોસ્ટેલ અને યોગ્ય રૂમમેટ્સ સીધા માલિક પાસેથી શોધો.",
    heroSubtitle:
      "StaySetu વિદ્યાર્થીઓ, નોકરિયાત વર્ગ અને મકાનમાલિકોને પારદર્શક ભાડા, ઘરના નિયમો અને શૂન્ય દલાલી સાથે જોડે છે.",
    searchPlaceholder:
      "વિસ્તાર, કોલેજ, મેટ્રો અથવા પિનકોડ શોધો (દા.ત. નવરંગપુરા, Navrangpura, 380009)",
    searchBtn: "શોધો",
    exploreStays: "રહેઠાણ શોધો",
    mapSearch: "નકશા પર શોધ",
    roommates: "રૂમમેટ્સ",
    tools: "ટૂલ્સ",
    guides: "માર્ગદર્શિકા",
    listFree: "મફત લિસ્ટ કરો",
    signIn: "સાઇન ઇન",
    zeroBrokerage: "અમદાવાદ · શૂન્ય દલાલી",
    compare: "સરખાવો",
    saved: "સાચવેલ",
    localitiesTitle: "અમદાવાદના લોકપ્રિય વિસ્તારો",
    costCalculator: "માસિક ખર્ચ કેલ્ક્યુલેટર",
    localityCompare: "વિસ્તારોની સરખામણી",
    checklists: "PG ચેકલિસ્ટ",
  },
  hi: {
    tagline: "अपनी जगह खोजें। अपने लोग खोजें।",
    heroTitle:
      "अहमदाबाद में PG, हॉस्टल और सही रूममेट सीधे मालिक से खोजें।",
    heroSubtitle:
      "StaySetu छात्रों, कामकाजी पेशेवरों और प्रॉपर्टी मालिकों को पारदर्शी किराए और ज़ीरो ब्रोकरेज के साथ जोड़ता है।",
    searchPlaceholder:
      "इलाका, कॉलेज, मेट्रो या पिनकोड खोजें (जैसे नवरंगपुरा, Navrangpura, 380009)",
    searchBtn: "खोजें",
    exploreStays: "प्रॉपर्टी खोजें",
    mapSearch: "मैप सर्च",
    roommates: "रूममेट्स",
    tools: "टूल्स",
    guides: "गाइड्स",
    listFree: "फ्री लिस्ट करें",
    signIn: "साइन इन",
    zeroBrokerage: "अहमदाबाद · ज़ीरो ब्रोकरेज",
    compare: "तुलना करें",
    saved: "सेव किए गए",
    localitiesTitle: "अहमदाबाद के लोकप्रिय इलाके",
    costCalculator: "मासिक खर्च कैलकुलेटर",
    localityCompare: "इलाकों की तुलना",
    checklists: "PG चेकलिस्ट",
  },
};
