import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";

export const metadata: Metadata = {
  title: "NerdWallet for Hair Clinics",
  description:
    "Compare verified hair clinics, track hairline progression from photos, and generate next-step recommendations."
};

const serif = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  weight: ["400", "500", "600", "700", "800"]
});

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={serif.variable}>
        <main className="page-shell">{children}</main>
      </body>
    </html>
  );
}
