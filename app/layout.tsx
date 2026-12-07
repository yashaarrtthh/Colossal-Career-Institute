import type { Metadata } from "next";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "Colossal Career Institute | JEE, NEET & Foundation in Kota", template: "%s | CCI Kota" },
  description: "Focused IIT-JEE, NEET UG and Foundation preparation in Kota, Rajasthan. Explore online and offline learning at Colossal Career Institute.",
  openGraph: { title: "Colossal Career Institute — Your Ambition Deserves a Colossal Beginning", description: "JEE, NEET and Foundation preparation in Kota, Rajasthan.", type: "website" },
  robots: { index: true, follow: true },
};

const instituteJsonLd = {
  "@context": "https://schema.org",
  "@type": "EducationalOrganization",
  name: "Colossal Career Institute",
  alternateName: "CCI Kota",
  telephone: "+91 82792 92517",
  address: {
    "@type": "PostalAddress",
    streetAddress: "412, New Rajeev Gandhi Nagar, Instrumentation Limited Colony",
    addressLocality: "Kota",
    addressRegion: "Rajasthan",
    postalCode: "324005",
    addressCountry: "IN",
  },
  openingHours: "Mo-Su 07:00-22:00",
  sameAs: [
    "https://www.youtube.com/@CCI-kota",
    "https://www.instagram.com/colossalcareerinstitutekota/",
    "https://in.linkedin.com/in/vishal-kumar-maurya-656062423",
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(instituteJsonLd) }} /><Navbar /><main>{children}</main><Footer /></body></html>;
}
