import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Institute & Student Login",
  description:
    "Sign in to your EduSmart Pro ERP administrator, teacher, student, or parent portal using your institution code.",
  alternates: {
    canonical: "https://edusmartpro.in/login",
  },
  openGraph: {
    title: "Institute & Student Login | EduSmart Pro ERP",
    description:
      "Access your school or coaching institute dashboard, attendance tracker, fee receipts, and class schedules.",
    url: "https://edusmartpro.in/login",
    siteName: "EduSmart Pro ERP",
    images: [
      {
        url: "/icons/icon-512x512.png",
        width: 512,
        height: 512,
        alt: "EduSmart Pro Login Portal",
      },
    ],
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Institute & Student Login | EduSmart Pro ERP",
    description:
      "Sign in to EduSmart Pro ERP for school & coaching admins, students, and parents.",
    images: ["/icons/icon-512x512.png"],
  },
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
