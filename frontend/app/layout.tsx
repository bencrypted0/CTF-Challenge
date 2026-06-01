import type { Metadata } from 'next';
import { Russo_One, Share_Tech_Mono } from 'next/font/google';
import './globals.css';
import Navbar from './components/Navbar';

const russoOne = Russo_One({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

const shareTechMono = Share_Tech_Mono({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'CTF Portal | Capture The Flag',
  description:
    'Enter the arena. Solve challenges, capture flags, and dominate the leaderboard in this elite Capture The Flag competition.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${russoOne.variable} ${shareTechMono.variable}`}>
      <body className="font-mono min-h-screen bg-bg-void text-text-primary">
        <Navbar />
        <main>{children}</main>
      </body>
    </html>
  );
}
