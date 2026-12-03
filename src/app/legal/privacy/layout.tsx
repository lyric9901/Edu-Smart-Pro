import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Privacy Policy and 100% institutional data ownership commitment for EduSmart Pro ERP platform operated by SHAHNAWAZ ALI.",
  alternates: {
    canonical: "https://edusmartpro.in/legal/privacy",
  },
  openGraph: {
    title: "Privacy Policy | EduSmart Pro ERP",
    description:
      "Learn how EduSmart Pro protects school, coaching, student, and fee records with zero third-party data sharing.",
    url: "https://edusmartpro.in/legal/privacy",
    siteName: "EduSmart Pro ERP",
    images: [
      {
        url: "/icons/icon-512x512.png",
        width: 512,
        height: 512,
        alt: "EduSmart Pro Privacy Policy",
      },
    ],
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Privacy Policy | EduSmart Pro ERP",
    description:
      "100% institutional data ownership and security policy for EduSmart Pro.",
    images: ["/icons/icon-512x512.png"],
  },
};

export default function PrivacyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
