import type { Metadata } from "next";
import { PresenterModeBar } from "@/components/ui/PresenterModeBar";
import "./globals.css";

export const metadata: Metadata = {
  title: "WattWise — Electricity Bill Forensics",
  description:
    "AI-powered electricity bill anomaly investigation and conservation scenario simulator.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-canvas text-ink-primary font-sans antialiased">
        {children}
        <PresenterModeBar />
      </body>
    </html>
  );
}
