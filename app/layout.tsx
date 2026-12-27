import type { Metadata, Viewport } from "next";
import { Besley } from "next/font/google";
import "./globals.css";

const besley = Besley({ variable: "--font-besley", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Qumies",
  description: "Qumies duduk di meja lantai, siap menemanimu. Elus dia, atau lempar bola untuknya.",
};
export const viewport: Viewport = { themeColor: "#1d4157", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={besley.variable}>
      <body>{children}</body>
    </html>
  );
}
