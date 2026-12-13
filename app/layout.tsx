
import type { Metadata } from "next";
import "./globals.css";
import {WebsiteContentProvider} from "./components/WebsiteContentProvider";

export const metadata: Metadata = {
  title: "RANI Logistics | Agriculture & Global Trade",
  description:
    "Indian agricultural products, natural products, manufactured goods and logistics coordination for domestic and international markets.",
  applicationName: "RANI Logistics",
  icons: {
    icon: "/rani-logo.png",
  },
  keywords: [
    "RANI Logistics",
    "Agricultural Products",
    "Indian Export",
    "Moringa Leaf Powder",
    "Coconut Oil",
    "Wood Ash Powder",
    "Merchant Trading",
    "International Logistics",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body><WebsiteContentProvider>{children}</WebsiteContentProvider></body>
    </html>
  );
}
