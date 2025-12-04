'use client'

import { redirect } from 'next/navigation'
import { useEffect, useState } from 'react'
import { supabaseBrowser } from '@/lib/supabase/browser'
import StoreInfoForm from '@/components/StoreInfoForm'
import PageLayout from '@/components/PageLayout'

export default function NewStorePage() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null)

  useEffect(() => {
    const checkAuth = async () => {
      const supabase = supabaseBrowser()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        redirect('/login')
      } else {
        setIsAuthenticated(true)
      }
    }

    checkAuth()
  }, [])

  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>読み込み中...</p>
      </div>
    )
  }

  return (
    <PageLayout title="基本情報入力">
        <StoreInfoForm />
    </PageLayout>
  )
}

