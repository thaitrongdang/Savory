import type { Metadata } from 'next'
import { RoutePreloader } from '@/components/effects/ReactBits'
import { WelcomePreloader } from '@/components/effects/WelcomePreloader'
import { LanguageProvider } from '@/state/LanguageContext'
import './globals.css'

export const metadata: Metadata = {
  title: 'Savory — Trợ lý bữa ăn AI & Kiểm soát ngân sách tuần',
  description:
    'Lên thực đơn 7 ngày vừa khít ngân sách, tạo giỏ hàng siêu thị giá thật, thanh toán VietQR và tích lũy phần tiền dư vào sổ tiết kiệm.',
  icons: { icon: '/favicon.png' },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500;1,600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-cream text-ink antialiased">
        <LanguageProvider>
          <WelcomePreloader />
          <RoutePreloader />
          {children}
        </LanguageProvider>
      </body>
    </html>
  )
}
