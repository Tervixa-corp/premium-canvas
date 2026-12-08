import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/hanken-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

const title = "Tervixa Canvas | Professional Website Design & AI Builder";
const description =
  "Professional website design by Hritvik, with plans from ₹4,999. Plan your project, review private demos, try an AI website starter, and launch with included care.";

export const metadata: Metadata = {
  metadataBase: new URL("https://canvas.tervixa.in"),
  title,
  description,
  applicationName: "Tervixa Canvas",
  alternates: { canonical: "https://canvas.tervixa.in/" },
  icons: {
    icon: [
      { url: "/favicon.png", sizes: "192x192", type: "image/png" },
      { url: "/favicon.ico", type: "image/x-icon" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    type: "website",
    siteName: "Tervixa Canvas",
    title,
    description,
    url: "https://canvas.tervixa.in/",
    images: ["/canvas-mark.png"],
  },
  twitter: { card: "summary", title, description, images: ["/canvas-mark.png"] },
};

export const viewport: Viewport = { themeColor: "#0a0a0f", colorScheme: "dark light" };

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://canvas.tervixa.in/#website",
      url: "https://canvas.tervixa.in/",
      name: "Tervixa Canvas",
      alternateName: ["TERVIXA CANVAS", "Canvas by Tervixa"],
      publisher: { "@id": "https://canvas.tervixa.in/#studio" },
      inLanguage: "en",
    },
    {
      "@type": "Organization",
      "@id": "https://canvas.tervixa.in/#studio",
      name: "Tervixa Canvas",
      url: "https://canvas.tervixa.in/",
      logo: "https://canvas.tervixa.in/canvas-mark.png",
      description: "A website design and development studio by Hritvik.",
    },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-view="site">
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        {children}
      </body>
    </html>
  );
}
