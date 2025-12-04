'use client'

interface PageLayoutProps {
  title: string
  subtitle?: string
  children: React.ReactNode
  contentMaxWidth?: string
}

export default function PageLayout({ title, subtitle, children, contentMaxWidth }: PageLayoutProps) {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 flex flex-col justify-center">
      <div className="max-w-[960px] mx-auto w-full">
        <div className="text-center py-16 mb-16">
          <h1 className="text-3xl font-semibold">
            {title}
          </h1>
          {subtitle && (
            <p className="text-base mt-2" style={{ fontSize: '16px' }}>
              {subtitle}
            </p>
          )}
        </div>
        <div 
          className="mt-16 mx-auto w-full"
          style={contentMaxWidth ? { maxWidth: contentMaxWidth } : {}}
        >
          {children}
        </div>
      </div>
    </main>
  )
}
