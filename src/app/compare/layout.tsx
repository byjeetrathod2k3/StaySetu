import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Compare Properties",
  description: "Side-by-side comparison of PGs, hostels, and co-living spaces in Ahmedabad.",
  robots: { index: false, follow: false },
};

export default function CompareLayout({ children }: { children: React.ReactNode }) {
  return children;
}
