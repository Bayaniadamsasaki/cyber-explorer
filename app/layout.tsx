import type { Metadata } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Cyber Explorer · Simulator Interaktif Keamanan & Jaringan",
  description:
    "Simulasi interaktif serangan dan pertahanan siber langkah demi langkah dengan visualisasi isometrik 3D, inspektor payload, dan mitigasi kode.",
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "CyberExplorer",
    title: "Cyber Explorer · Simulator Interaktif Keamanan & Jaringan",
    description:
      "Simulasi interaktif serangan dan pertahanan siber langkah demi langkah dengan visualisasi isometrik 3D, inspektor payload, dan mitigasi kode.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Cyber Explorer · Simulator Interaktif Keamanan & Jaringan",
    description:
      "Simulasi interaktif serangan dan pertahanan siber langkah demi langkah dengan visualisasi isometrik 3D, inspektor payload, dan mitigasi kode.",
  },
};

const THEME_INIT_SCRIPT = `
try {
  const saved = localStorage.getItem('cyber-explorer:theme');
  const dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
} catch {
  document.documentElement.dataset.theme = 'dark';
}
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} h-full`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full overflow-x-hidden xl:h-full xl:overflow-hidden">{children}</body>
    </html>
  );
}
