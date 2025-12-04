import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

// 環境変数が設定されていない場合でもダミークライアントを作成してアプリがクラッシュしないようにする
console.log("----------", supabaseUrl)
console.log(supabaseUrl, supabaseAnonKey)
export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : createClient('https://placeholder.supabase.co', 'placeholder-key')

// 環境変数が設定されているかチェック
export const isSupabaseConfigured = !!(supabaseUrl && supabaseAnonKey)

