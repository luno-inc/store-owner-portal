import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Odekake - 店舗情報管理',
  description: '店舗情報を管理するアプリケーション',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  )
}

