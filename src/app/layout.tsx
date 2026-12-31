import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Manrope, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { BRAND_CONFIG } from "@/config/brand";
import { getCurrentUser } from "@/lib/auth";
import { CompareProvider } from "@/components/providers/CompareProvider";
import { ConsentProvider } from "@/components/providers/ConsentProvider";
import { LanguageProvider } from "@/components/providers/LanguageProvider";
import { AppChrome } from "@/components/layout/AppChrome";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#40243B",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(BRAND_CONFIG.siteUrl),
  title: {
    default: `${BRAND_CONFIG.name} — ${BRAND_CONFIG.tagline} | Ahmedabad PG, Hostels & Roommates`,
    template: `%s | ${BRAND_CONFIG.name}`,
  },
  description: BRAND_CONFIG.description,
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/favicon.ico",
    apple: "/brand/icon-dark.jpg",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: BRAND_CONFIG.name,
    images: [
      {
        url: "/brand/logo-dark-wide.jpg",
        width: 1200,
        height: 416,
        alt: `${BRAND_CONFIG.name} — ${BRAND_CONFIG.tagline}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND_CONFIG.name} — ${BRAND_CONFIG.tagline}`,
    description: BRAND_CONFIG.description,
    images: ["/brand/logo-dark-wide.jpg"],
  },
  verification: process.env.NEXT_PUBLIC_GSC_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION }
    : undefined,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();

  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: BRAND_CONFIG.name,
    url: BRAND_CONFIG.siteUrl,
    logo: `${BRAND_CONFIG.siteUrl}/brand/logo-mark.svg`,
    slogan: BRAND_CONFIG.tagline,
    ...(BRAND_CONFIG.contactEmail
      ? {
          contactPoint: {
            "@type": "ContactPoint",
            email: BRAND_CONFIG.contactEmail,
            contactType: "customer support",
            areaServed: "IN",
            availableLanguage: ["English", "Gujarati", "Hindi"],
          },
        }
      : {}),
  };

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: BRAND_CONFIG.name,
    url: BRAND_CONFIG.siteUrl,
    potentialAction: {
      "@type": "SearchAction",
      target: `${BRAND_CONFIG.siteUrl}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  const gaMeasurementId =
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || "G-229CNGZ95M";
  const gtmId = process.env.NEXT_PUBLIC_GTM_ID?.trim() || "GTM-TNV7ZJB6";

  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${manrope.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script
          async
          src={`https://www.googletagmanager.com/gtm.js?id=${gtmId}`}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${gaMeasurementId}');`,
          }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[#FFFAF1] text-[#162B2B]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <ConsentProvider>
          <LanguageProvider>
            <CompareProvider>
              <AppChrome
                user={
                  user
                    ? { id: user.id, name: user.name, role: user.role }
                    : null
                }
              >
                {children}
              </AppChrome>
            </CompareProvider>
          </LanguageProvider>
        </ConsentProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
