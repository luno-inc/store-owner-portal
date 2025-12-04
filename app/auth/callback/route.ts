import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const error = requestUrl.searchParams.get('error')

  console.log('[AUTH CALLBACK] Request URL:', requestUrl.toString())
  console.log('[AUTH CALLBACK] Code:', code ? 'present' : 'missing')
  console.log('[AUTH CALLBACK] Error param:', error)

  // エラーパラメータがある場合はログインページにリダイレクト
  if (error) {
    console.error('[AUTH CALLBACK] OAuth error:', error)
    return NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent(error)}`, request.url)
    )
  }

  // codeパラメータがない場合はエラー
  if (!code) {
    console.error('[AUTH CALLBACK] Missing code parameter')
    return NextResponse.redirect(
      new URL('/login?error=missing_code', request.url)
    )
  }

  // クッキーストアを取得
  const cookieStore = cookies()

  // デバッグ: クッキーを確認
  const allCookies = cookieStore.getAll()
  console.log('[AUTH CALLBACK] All cookies:', allCookies.map(c => c.name))
  const codeVerifierCookie = allCookies.find(c => c.name.includes('code-verifier'))
  console.log('[AUTH CALLBACK] Code verifier cookie:', codeVerifierCookie ? 'found' : 'not found')
  if (codeVerifierCookie) {
    console.log('[AUTH CALLBACK] Code verifier value length:', codeVerifierCookie.value.length)
  }

  // Supabaseクライアントを作成
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          const cookies = cookieStore.getAll()
          console.log('[AUTH CALLBACK] getAll() called, returning', cookies.length, 'cookies')
          cookies.forEach(cookie => {
            if (cookie.name.includes('code-verifier')) {
              console.log('[AUTH CALLBACK] Code verifier in getAll():', cookie.name, 'value length:', cookie.value.length)
            }
          })
          return cookies
        },
        setAll(cookiesToSet) {
          console.log('[AUTH CALLBACK] setAll() called with', cookiesToSet.length, 'cookies')
          cookiesToSet.forEach(({ name, value, options }) => {
            // cookieStoreに設定（Next.jsのcookies()で設定したクッキーは自動的にレスポンスに含まれる）
            cookieStore.set(name, value, options)
          })
        },
      },
    }
  )

  // codeをセッションに交換
  console.log('[AUTH CALLBACK] Exchanging code for session...')
  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)

  if (exchangeError) {
    console.error('[AUTH CALLBACK] Exchange error:', exchangeError)
    return NextResponse.redirect(
      new URL(
        `/login?error=${encodeURIComponent(exchangeError.message)}`,
        request.url
      )
    )
  }

  console.log('[AUTH CALLBACK] Code exchanged successfully')

  // ユーザー情報を取得
  console.log('[AUTH CALLBACK] Getting user...')
  const {
    data: { user },
    error: getUserError,
  } = await supabase.auth.getUser()

  if (getUserError || !user) {
    console.error('[AUTH CALLBACK] Get user error:', getUserError)
    return NextResponse.redirect(
      new URL('/login?error=user_not_found', request.url)
    )
  }

  console.log('[AUTH CALLBACK] User found:', user.id)

  // プロフィールを確認して、既に設定済みかどうかをチェック
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, display_name')
    .eq('id', user.id)
    .single()

  // プロフィールが存在し、display_nameが設定されている場合はダッシュボードへ
  if (profile && profile.display_name) {
    console.log('[AUTH CALLBACK] Profile exists and display_name is set, redirecting to /dashboard')
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  // 新規ユーザーの場合はプロフィール設定画面へ
  console.log('[AUTH CALLBACK] New user or profile not set, redirecting to /profile/setup')
  // cookieStore.set()で設定したクッキーは自動的にレスポンスに含まれる
  return NextResponse.redirect(new URL('/profile/setup', request.url))
}

