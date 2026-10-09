import "./globals.css";
import { ClerkProvider } from '@clerk/nextjs'
import { AppShell } from "@/components/AppShell";
import { UserSync } from "@/components/UserSync";

import { APP_NAME, TAGLINE } from "@/lib/brand";

export const metadata = {
  title: APP_NAME,
  description: TAGLINE,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider
      appearance={{
        variables: {
          colorPrimary: '#6C63C7',
          colorBackground: '#FFFFFF',
          colorText: '#1E2433',
          borderRadius: '0.5rem',
        },
      }}
    >
      <html lang="en">
        <body className="min-h-screen">
          <UserSync />
          <AppShell>
            {children}
          </AppShell>
        </body>
      </html>
    </ClerkProvider>
  );
}