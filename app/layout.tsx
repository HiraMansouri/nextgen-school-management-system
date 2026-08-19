import type { Metadata } from 'next';
import './globals.css';
import { ReduxProvider } from '@/src/store';

export const metadata: Metadata = {
  title: 'سامانه مدیریت جامع مدارس هوشمند نیکان | NextGen School Platform',
  description: 'سیستم جامع مدیریت هوشمند مدارس، کارنامه، حضور و غیاب، کلاس‌های آنلاین و ارتباط مستمر با اولیا.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="fa"
      dir="rtl"
      className="h-full bg-[#f8fafc] text-slate-900 antialiased selection:bg-blue-600 selection:text-white"
    >
      <body suppressHydrationWarning className="min-h-full flex flex-col bg-[#f8fafc] text-slate-900">
        <ReduxProvider>{children}</ReduxProvider>
      </body>
    </html>
  );
}

