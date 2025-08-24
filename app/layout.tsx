// app/layout.tsx
import type { Metadata } from "next";
import { Inter, Sora } from "next/font/google";
import { cn } from "@/lib/utils";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const sora  = Sora({ subsets: ["latin"], variable: "--font-sora" });

export const metadata: Metadata = {
  title: "AI Image Editor",
  description: "Enhance, recolor, remove backgrounds/objects, crop for social, and brand.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider
      appearance={{
        variables: { colorPrimary: "#f59e0b" }, // amber 500
      }}
    >
      <html lang="en" className={cn(inter.variable, sora.variable)}>
        <body className={cn("font-sans antialiased bg-background text-foreground")}>
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
