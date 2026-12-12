import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pet & Place: family test",
  description: "Your dog, acting like a person, in your own home. Private test.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body>{children}</body>
    </html>
  );
}
