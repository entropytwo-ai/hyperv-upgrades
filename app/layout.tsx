import { DM_Sans, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import type { Metadata } from 'next'

// Fonts are downloaded once at build time and self-hosted in ./out (no runtime CDN calls).
const dmSans = DM_Sans({ subsets: ['latin'], variable: '--font-sans' })
const jakartaSans = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-display' })
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' })

const basePath = process.env.NEXT_BASE_PATH || ''

export const metadata: Metadata = {
  title: 'Hyper-V Cluster Rolling Upgrade Guide',
  description:
    'Windows Server 2016 to 2019 rolling upgrade guide for two-node Hyper-V clusters with StarWind VSAN and Veeam.',
  icons: { icon: `${basePath}/favicon.svg` },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="light" suppressHydrationWarning>
      <body className={`${dmSans.variable} ${jakartaSans.variable} ${jetbrainsMono.variable} font-sans`}>
        {children}
      </body>
    </html>
  )
}
