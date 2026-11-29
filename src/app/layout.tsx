import './globals.css';

import { ThemeProvider } from '@/components/theme-provider';
import { Toaster } from '@/components/ui/sonner';
import localFont from 'next/font/local';

import type { Metadata } from "next";
import { LocaleProvider } from '@/lib/LocaleProvider';
import { QueryProvider } from '@/providers/query-provider';

export const metadata: Metadata = {
  title: `Speed-Queen`,
};

const sukhumvit = localFont({
  variable: '--font-sukhumvit',
  src: [
    { path: './fonts/SukhumvitSet-Medium.ttf', weight: '300', style: 'normal' },
    { path: './fonts/SukhumvitSet-Bold.ttf', weight: '700', style: 'normal' },
  ],
})

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" suppressHydrationWarning className='select-none'>
      <head>
        <link rel="icon" href={"/icon.png"} type="image/png" />
      </head>
      <body className={`${sukhumvit.variable} font-sukhumvit`}>
        <QueryProvider>
          <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
            <LocaleProvider>
              {children}
            </LocaleProvider>
            <Toaster />
          </ThemeProvider>
        </QueryProvider>
      </body>
    </html>
  );
}