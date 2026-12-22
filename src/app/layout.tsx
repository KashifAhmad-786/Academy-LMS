import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Academy LMS — Multi-Branch Management",
  description:
    "Multi-branch academy management system with attendance tracking, timetable management, and n8n email automation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#f6f7f2] font-sans text-stone-900">
        {children}
      </body>
    </html>
  );
}
