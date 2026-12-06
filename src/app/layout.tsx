import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'ExamPrompt — Build Exam-Ready Study Prompts in Seconds',
  description:
    'Free, 100% client-side exam study prompt builder. Combine PPTs, handwritten notes, and PYQs into structured, anti-hallucination prompts for Gemini, ChatGPT, Claude, and NotebookLM.',
  applicationName: 'ExamPrompt',
  keywords: [
    'exam study prompt generator',
    'AI study prompt builder',
    'PYQ prompt',
    'exam revision prompt',
    'ChatGPT study prompt',
    'Gemini study prompt',
  ],
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#fafafa',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-neutral-50 font-sans text-neutral-900 antialiased selection:bg-neutral-900 selection:text-white">
        {children}
      </body>
    </html>
  );
}