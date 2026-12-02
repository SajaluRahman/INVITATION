import type { Metadata, Viewport } from "next";
import {
  Cormorant_Garamond,
  Jost,
  Great_Vibes,
  Amiri,
} from "next/font/google";
import { EVENTS_CONTENT, SITE_CONFIG, VENUE_CONTENT } from "@/lib/constants";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const jost = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-jost",
  display: "swap",
});

const greatVibes = Great_Vibes({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-great-vibes",
  display: "swap",
});

const amiri = Amiri({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-amiri",
  display: "swap",
});

function getMetadataBase(): URL {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return new URL(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }
  if (process.env.VERCEL_URL) {
    return new URL(`https://${process.env.VERCEL_URL}`);
  }
  return new URL(SITE_CONFIG.url);
}

export const metadata: Metadata = {
  metadataBase: getMetadataBase(),
  title: SITE_CONFIG.title,
  description: SITE_CONFIG.description,
  keywords: [
    "Jasalu and Rinsa",
    "Jasalu Rahman",
    "Rinsa Illiyas",
    "Save the Date",
    "Kerala Muslim Wedding",
    "Nikkah 2026",
    "Wayanad Wedding",
    "Alma Convention Center",
    "Sulthan Bathery",
  ],
  authors: [{ name: "Jasalu Rahman & Rinsa Illiyas" }],
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  appleWebApp: {
    capable: true,
    title: "Jasalu & Rinsa",
    statusBarStyle: "default",
  },
  openGraph: {
    title: SITE_CONFIG.title,
    description: SITE_CONFIG.description,
    url: "/",
    type: "website",
    locale: "en_IN",
    siteName: "Jasalu & Rinsa · Wedding Invitation",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_CONFIG.title,
    description: SITE_CONFIG.description,
  },
};

export const viewport: Viewport = {
  themeColor: SITE_CONFIG.themeColor,
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const weddingStructuredData = {
  "@context": "https://schema.org",
  "@graph": EVENTS_CONTENT.map((event) => ({
    "@type": "Event",
    name: `Jasalu & Rinsa — ${event.title === "NIKKAH" ? "Nikkah" : "Wedding Reception"}`,
    startDate:
      event.id === "nikkah"
        ? "2026-12-26T16:00:00+05:30"
        : "2026-12-27T18:00:00+05:30",
    endDate:
      event.id === "nikkah"
        ? "2026-12-26T18:30:00+05:30"
        : "2026-12-27T21:30:00+05:30",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    location: {
      "@type": "Place",
      name: VENUE_CONTENT.name,
      address: {
        "@type": "PostalAddress",
        streetAddress: VENUE_CONTENT.addressLine1,
        addressLocality: "Sulthan Bathery",
        addressRegion: "Kerala",
        addressCountry: "IN",
      },
    },
    description: event.description,
  })),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jost.variable} ${greatVibes.variable} ${amiri.variable}`}
    >
      <body className="font-sans bg-cream-100 text-sage-800 antialiased relative">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(weddingStructuredData),
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 paper-grain opacity-70"
        />
        {children}
      </body>
    </html>
  );
}
