import { redirect } from 'next/navigation'
import { supabaseServer } from '@/lib/supabase/server'
import Link from 'next/link'
import PageLayout from '@/components/PageLayout'

export default async function DashboardPage() {
  const supabase = supabaseServer()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  // 店舗一覧を取得
  const { data: stores, error: storesError } = await supabase
    .from('stores')
    .select('id, store_name, created_at')
    .order('created_at', { ascending: false })

  return (
    <PageLayout title="ダッシュボード">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* プロフィールセクション */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">プロフィール</h2>
          <div className="space-y-2 mb-4">
          <p>
            <span className="font-medium">表示名:</span>{' '}
            {profile?.display_name || '未設定'}
          </p>
          <p>
            <span className="font-medium">メールアドレス:</span> {user.email}
          </p>
          <p>
            <span className="font-medium">ロール:</span> {profile?.role || 'user'}
          </p>
        </div>
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
            >
              ログアウト
            </button>
          </form>
        </div>

        {/* 登録店舗一覧セクション */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">登録店舗一覧</h2>
          {storesError ? (
            <p className="text-red-500">店舗情報の取得に失敗しました</p>
          ) : !stores || stores.length === 0 ? (
            <p className="text-gray-500 mb-4">登録されている店舗がありません</p>
          ) : (
            <div className="space-y-3 mb-4">
              {stores.map((store) => (
                <div
                  key={store.id}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <span className="font-medium text-gray-900">{store.store_name}</span>
                  <Link
                    href={`/store/edit/${store.id}`}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                  >
                    編集
                  </Link>
                </div>
              ))}
            </div>
          )}
          <div className="flex justify-center">
            <Link
              href="/store/new"
              className="block w-full sm:w-[240px] px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-center"
            >
              店舗を追加登録
            </Link>
          </div>
        </div>
      </div>
    </PageLayout>
  )
}

