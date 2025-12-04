import { redirect } from 'next/navigation'
import { supabaseServer } from '@/lib/supabase/server'

export default async function HomePage() {
  const supabase = supabaseServer()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) {
    redirect('/dashboard')
  } else {
    redirect('/login')
  }
}

