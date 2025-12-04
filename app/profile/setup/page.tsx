'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabaseBrowser } from '@/lib/supabase/browser'
import PageLayout from '@/components/PageLayout'

export default function ProfileSetupPage() {
  const [displayName, setDisplayName] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [user, setUser] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const checkAuth = async () => {
      const supabase = supabaseBrowser()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.push('/login')
        return
      }

      setUser(user)

      // プロファイルを取得（初期値として使用）
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id, display_name')
        .eq('id', user.id)
        .single()

      if (profileError && profileError.code !== 'PGRST116') {
        // PGRST116は「レコードが見つからない」エラー
        console.error('Profile fetch error:', profileError)
        setError('プロファイルの取得に失敗しました')
        setIsLoading(false)
        return
      }

      // 既にプロフィールが設定済み（display_nameがある）場合は、ダッシュボードにリダイレクト
      if (profile && profile.display_name) {
        router.push('/dashboard')
        return
      }

      // デフォルト値を設定（トリガーで作成されたdisplay_nameまたはGoogleから取得した名前）
      const defaultName =
        profile?.display_name ||
        (user.user_metadata as any)?.full_name ||
        (user.user_metadata as any)?.name ||
        user.email ||
        ''
      setDisplayName(defaultName)
      setIsLoading(false)
    }

    checkAuth()
  }, [router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!displayName.trim()) {
      setError('表示名を入力してください')
      return
    }

    if (!user) {
      setError('ユーザー情報を取得できませんでした')
      return
    }

    setIsSubmitting(true)

    try {
      const supabase = supabaseBrowser()

      // profiles テーブルのdisplay_nameを更新
      // トリガーでprofilesは既に作成されているので、upsertで更新
      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          display_name: displayName.trim(),
        })

      if (profileError) {
        console.error('profiles upsert error:', profileError)
        setError('プロファイルの更新に失敗しました: ' + profileError.message)
        setIsSubmitting(false)
        return
      }

      // 成功したらダッシュボードにリダイレクト
      router.push('/dashboard')
    } catch (err) {
      console.error('Error:', err)
      setError('エラーが発生しました')
      setIsSubmitting(false)
    }
  }

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>読み込み中...</p>
      </div>
    )
  }

  return (
    <PageLayout title="アカウント設定 (編集可能)">
      <div className="bg-white p-6 sm:p-8 rounded-lg shadow-md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <input
              id="displayName"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="表示名を入力"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              required
              disabled={isSubmitting}
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {isSubmitting ? '処理中...' : 'この名前で進む'}
          </button>
        </form>
      </div>
    </PageLayout>
  )
}
