import type { Metadata, Viewport } from 'next';
import './globals.css';
import { APP_NAME, APP_TAGLINE } from '@/lib/brand';
import { BottomNav } from '@/components/layout/BottomNav';
import { DisclaimerFloatingButton, DisclaimerProvider } from '@/components/layout/DisclaimerButton';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';

export const metadata: Metadata = {
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: 'default' },
  title: `${APP_NAME} — ${APP_TAGLINE}`,
  description: 'A free learning tool to explore NSE/BSE stocks and try practice scenarios with play money. Not investment advice.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#4f46e5' };

// Light by default. Runs before first paint so people who chose dark don't see a flash of light.
const THEME_SCRIPT = `try{var t=localStorage.getItem('theme');if(t==='dark'){document.documentElement.classList.add('dark');}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col pb-20 md:pb-0">
      <DisclaimerProvider>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
        <Header />
        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 md:py-8">{children}</main>
        <Footer />
        <BottomNav />
        <DisclaimerFloatingButton />
      </DisclaimerProvider>
      </body>
    </html>
  );
}
