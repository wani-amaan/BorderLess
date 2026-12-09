import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Mono, Newsreader, Plus_Jakarta_Sans } from 'next/font/google';
import { QueryProvider } from '@/components/providers/QueryProvider';
import { cn } from '@/lib/utils';
import './globals.css';

const fontDisplay = Newsreader({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-display',
});

const fontSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
});

const fontMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'BorderLess \u2014 Global FX & Macro Atlas',
  description:
    'Convert 160+ world currencies on an interactive 3D Earth with live macro indicators, central banks, and currency correlations.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn(
        'antialiased',
        fontDisplay.variable,
        fontSans.variable,
        fontMono.variable
      )}
    >
      <body className="min-h-[100dvh] overflow-x-clip bg-background text-foreground selection:bg-primary/15 selection:text-primary">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
