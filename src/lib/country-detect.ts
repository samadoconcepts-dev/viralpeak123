// Country detection from service names
const COUNTRY_PATTERNS: { pattern: RegExp; code: string; flag: string; label: string }[] = [
  { pattern: /\b(USA|United States|US|American)\b/i, code: "US", flag: "🇺🇸", label: "USA" },
  { pattern: /\b(UK|United Kingdom|British|England)\b/i, code: "GB", flag: "🇬🇧", label: "UK" },
  { pattern: /\b(Brazil|Brazilian|BR)\b/i, code: "BR", flag: "🇧🇷", label: "Brazil" },
  { pattern: /\b(India|Indian|IN)\b/i, code: "IN", flag: "🇮🇳", label: "India" },
  { pattern: /\b(Nigeria|Nigerian|NG)\b/i, code: "NG", flag: "🇳🇬", label: "Nigeria" },
  { pattern: /\b(Germany|German|DE)\b/i, code: "DE", flag: "🇩🇪", label: "Germany" },
  { pattern: /\b(France|French|FR)\b/i, code: "FR", flag: "🇫🇷", label: "France" },
  { pattern: /\b(Turkey|Turkish|TR)\b/i, code: "TR", flag: "🇹🇷", label: "Turkey" },
  { pattern: /\b(Russia|Russian|RU)\b/i, code: "RU", flag: "🇷🇺", label: "Russia" },
  { pattern: /\b(Indonesia|Indonesian|ID)\b/i, code: "ID", flag: "🇮🇩", label: "Indonesia" },
  { pattern: /\b(Japan|Japanese|JP)\b/i, code: "JP", flag: "🇯🇵", label: "Japan" },
  { pattern: /\b(Korea|Korean|KR)\b/i, code: "KR", flag: "🇰🇷", label: "Korea" },
  { pattern: /\b(Arab|Arabic|Saudi|UAE|Middle East)\b/i, code: "AE", flag: "🇦🇪", label: "Arab" },
  { pattern: /\b(Spain|Spanish|ES)\b/i, code: "ES", flag: "🇪🇸", label: "Spain" },
  { pattern: /\b(Italy|Italian|IT)\b/i, code: "IT", flag: "🇮🇹", label: "Italy" },
  { pattern: /\b(Mexico|Mexican|MX)\b/i, code: "MX", flag: "🇲🇽", label: "Mexico" },
  { pattern: /\b(Canada|Canadian|CA)\b/i, code: "CA", flag: "🇨🇦", label: "Canada" },
  { pattern: /\b(Australia|Australian|AU)\b/i, code: "AU", flag: "🇦🇺", label: "Australia" },
  { pattern: /\b(Philippines|Filipino|PH)\b/i, code: "PH", flag: "🇵🇭", label: "Philippines" },
  { pattern: /\b(Pakistan|Pakistani|PK)\b/i, code: "PK", flag: "🇵🇰", label: "Pakistan" },
  { pattern: /\bWorldwide\b/i, code: "WW", flag: "🌍", label: "Worldwide" },
  { pattern: /\bGlobal\b/i, code: "WW", flag: "🌍", label: "Global" },
];

export interface CountryInfo {
  code: string;
  flag: string;
  label: string;
}

export function detectCountry(text: string): CountryInfo | null {
  for (const { pattern, code, flag, label } of COUNTRY_PATTERNS) {
    if (pattern.test(text)) {
      return { code, flag, label };
    }
  }
  return null;
}

/** Detect country from multiple fields (name, description, category) */
export function detectCountryFromService(name: string, description?: string, category?: string): CountryInfo | null {
  return detectCountry(name) || (description ? detectCountry(description) : null) || (category ? detectCountry(category) : null);
}

export function getUniqueCountries(serviceNames: string[]): CountryInfo[] {
  const seen = new Set<string>();
  const result: CountryInfo[] = [];
  for (const name of serviceNames) {
    const country = detectCountry(name);
    if (country && !seen.has(country.code)) {
      seen.add(country.code);
      result.push(country);
    }
  }
  return result.sort((a, b) => a.label.localeCompare(b.label));
}

/** Detect whether a service is powered by Real Accounts or Bots, from text. */
export type AccountType = "real" | "bot" | "mixed" | "unknown";
export interface AccountTypeInfo {
  type: AccountType;
  label: string;
}

export function detectAccountType(...texts: (string | undefined | null)[]): AccountTypeInfo {
  const t = texts.filter(Boolean).join(" ").toLowerCase();
  if (!t) return { type: "unknown", label: "Unknown" };
  const real = /(real\s*accounts?|real\s*users?|real\s*people|organic|genuine|active\s*users?|premium\s*accounts?|hq\s*accounts?|high\s*quality)/i.test(t);
  const bot = /(\bbots?\b|bot\s*accounts?|fake|low\s*quality|cheap|mass)/i.test(t);
  if (real && bot) return { type: "mixed", label: "Mixed" };
  if (real) return { type: "real", label: "Real Accounts" };
  if (bot) return { type: "bot", label: "Bot" };
  return { type: "unknown", label: "Unknown" };
}
