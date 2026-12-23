// Multilingual (English, Gujarati, Hindi) & Typo-Tolerant Search Intelligence for Ahmedabad

const MULTILINGUAL_SYNONYMS: Record<string, string> = {
  // Gujarati locality & term mappings
  "નવરંગપુરા": "navrangpura",
  "સેટેલાઇટ": "satellite",
  "પ્રહલાદ નગર": "prahlad-nagar",
  "બોડકદેવ": "bodakdev",
  "થલતેજ": "thaltej",
  "વસ્ત્રાપુર": "vastrapur",
  "ચાંદખેડા": "chandkheda",
  "પાલડી": "paldi",
  "નારણપુરા": "naranpura",
  "મણિનગર": "maninagar",
  "બોપલ": "bopal",
  "ગોતા": "gota",
  "ગુજરાત યુનિવર્સિટી": "gujarat-university",
  "મેટ્રો": "metro",
  "હોસ્ટેલ": "hostel",
  "પીજી": "pg",
  // Hindi locality & term mappings
  "नवरंगपुरा": "navrangpura",
  "सेटेलाइट": "satellite",
  "प्रहलाद नगर": "prahlad-nagar",
  "बोदकदेव": "bodakdev",
  "थलतेज": "thaltej",
  "वस्त्रापुर": "vastrapur",
  "चांदखेड़ा": "chandkheda",
  "पालडी": "paldi",
  "नारणपुरा": "naranpura",
  "मणिनगर": "maninagar",
  "बोपल": "bopal",
  "गोता": "gota",
  "गुजरात यूनिवर्सिटी": "gujarat-university",
  "हॉस्टल": "hostel",
  "पीजी": "pg",
  // Common spelling variants
  "navrang": "navrangpura",
  "navrngpura": "navrangpura",
  "satelite": "satellite",
  "prahladnagar": "prahlad-nagar",
  "prhlad": "prahlad-nagar",
  "chandkeda": "chandkheda",
  "vastrapr": "vastrapur",
  "sg highway": "sg-highway",
  "s g highway": "sg-highway",
  "cg road": "cg-road",
  "gujarat uni": "gujarat-university",
  "gujrat university": "gujarat-university",
};

export function normalizeSearchQuery(raw: string): string {
  const q = raw.trim().toLowerCase();
  if (MULTILINGUAL_SYNONYMS[q]) {
    return MULTILINGUAL_SYNONYMS[q];
  }
  for (const [term, mapped] of Object.entries(MULTILINGUAL_SYNONYMS)) {
    if (q.includes(term.toLowerCase())) {
      return q.replace(term.toLowerCase(), mapped);
    }
  }
  return q;
}

export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array(n + 1).fill(0)
  );
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

export function fuzzyMatch(query: string, target: string): boolean {
  const q = normalizeSearchQuery(query);
  const t = target.toLowerCase();
  if (!q) return true;
  if (t.includes(q) || t.replace(/-/g, " ").includes(q)) return true;

  // Token-level typo tolerance (distance <= 2 for words >= 5 chars)
  const qTokens = q.split(/\s+/).filter((w) => w.length >= 4);
  const tTokens = t.split(/[\s-]+/).filter((w) => w.length >= 4);
  for (const qt of qTokens) {
    for (const tt of tTokens) {
      const maxDist = qt.length >= 7 ? 2 : 1;
      if (levenshtein(qt, tt) <= maxDist) return true;
    }
  }
  return false;
}
