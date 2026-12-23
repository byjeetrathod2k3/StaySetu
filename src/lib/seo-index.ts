// SEO Index Eligibility & Crawl Control

export function isIndexableLocalityPage(listingCount: number, hasDescription: boolean): boolean {
  // Prevent thin pages from polluting the index unless they have useful content or inventory
  return listingCount > 0 || hasDescription;
}

export function formatIndianPhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) {
    return `+91-${digits.slice(0, 5)}-${digits.slice(5)}`;
  }
  if (digits.length === 12 && digits.startsWith("91")) {
    return `+91-${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  return raw;
}
