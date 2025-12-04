export type Profile = {
  id: string
  display_name: string | null
  role: 'user' | 'admin'
  created_at: string
}

export type StoreOwner = {
  id: string
  user_id: string
  store_id: string
  role: 'owner' | 'staff'
  is_active: boolean
  created_at: string
  updated_at: string
}

