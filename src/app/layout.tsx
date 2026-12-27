/*
 * Created by Lin Liang-Han on 2023-7-10.
 */

import "./globals.css";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Minesweeper",
  description: "Minesweeper developed in nextjs, react, typescript and mui",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
