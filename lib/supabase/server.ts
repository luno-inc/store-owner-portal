import { cookies } from 'next/headers'
import { createServerClient, type CookieOptions } from '@supabase/ssr'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabaseServer = () => {
  const cookieStore = cookies()

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options?: CookieOptions }>) {
        // Server ComponentではCookieを変更できないため、空の関数として実装
        // 読み取り専用の操作（getUser()など）では問題ない
        // Route HandlerやServer Actionでは、専用のクライアント実装を使用する
        // Cookieの変更が必要な場合は、Route Handler内で直接実装すること
      },
    },
  } as any)
}

