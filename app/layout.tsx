import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NerdWallet for Hair Clinics",
  description:
    "Compare verified hair clinics, track hairline progression from photos, and generate next-step recommendations."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <main className="page-shell">{children}</main>
      </body>
    </html>
  );
}
