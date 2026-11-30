import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Messhall — Campus Dining & Mess Operations",
  description:
    "Daily meal schedules, instant pass check-ins, rebate ledgers, and kitchen prep operations for hostel dining halls.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Newsreader:opsz,wght@6..72,400;6..72,500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#f7f4ee] text-[#1f1b16] antialiased selection:bg-[#b84a27]/15 selection:text-[#1f1b16]">
        {children}
      </body>
    </html>
  );
}
