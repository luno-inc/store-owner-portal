'use client'

import { redirect, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { supabaseBrowser } from '@/lib/supabase/browser'
import StoreInfoForm, { type ImageCategory } from '@/components/StoreInfoForm'
import PageLayout from '@/components/PageLayout'

interface StoreData {
  id: string
  store_name: string
  thumbnail_image_url: string
  image_urls: string[]
  image_data?: Array<{ url: string; category: string }> // 画像のカテゴリ情報
  menu_image_urls?: string[]
  menu_image_data?: Array<{ url: string; category: string; menuType?: 'lunch' | 'dinner' | 'other' }> // メニュー画像のカテゴリ情報
  google_map_link: string
  postal_code?: string
  address1?: string
  address2?: string
  reservation_links?: string[] | Array<{ siteName: string; url: string }> | { [siteName: string]: string }
  business_hours: any[]
  tags: any
}

export default function EditStorePage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const { id } = params
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null)
  const [storeData, setStoreData] = useState<StoreData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadData = async () => {
      const supabase = supabaseBrowser()
      
      // 認証チェック
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        redirect('/login')
        return
      }

      setIsAuthenticated(true)

      // 店舗データを取得
      const { data, error: fetchError } = await supabase
        .from('stores')
        .select('*')
        .eq('id', id)
        .single()

      if (fetchError) {
        console.error('店舗データの取得エラー:', fetchError)
        setError('店舗情報の取得に失敗しました')
        setIsLoading(false)
        return
      }

      if (!data) {
        setError('店舗が見つかりません')
        setIsLoading(false)
        return
      }

      // デバッグ: 取得したデータを確認
      console.log('取得した店舗データ:', data)
      console.log('reservation_links:', data.reservation_links)
      console.log('reservation_linksの型:', typeof data.reservation_links)
      console.log('reservation_linksが配列か:', Array.isArray(data.reservation_links))
      if (data.reservation_links && Array.isArray(data.reservation_links) && data.reservation_links.length > 0) {
        console.log('reservation_linksの最初の要素:', data.reservation_links[0])
      }

      setStoreData(data)
      setIsLoading(false)
    }

    loadData()
  }, [id])

  // reservation_linksをオブジェクト形式に変換
  const convertReservationLinks = (reservationLinks?: string[] | Array<{ siteName: string; url: string }> | { [siteName: string]: string } | string | null): { [siteName: string]: string } => {
    console.log('[convertReservationLinks] 入力:', reservationLinks)
    console.log('[convertReservationLinks] 型:', typeof reservationLinks)
    
    if (!reservationLinks) {
      console.log('[convertReservationLinks] reservationLinksが空のため空オブジェクトを返す')
      return {}
    }
    
    // 文字列の場合（JSON文字列の可能性）
    if (typeof reservationLinks === 'string') {
      console.log('[convertReservationLinks] 文字列形式を検出、パースを試行')
      try {
        const parsed = JSON.parse(reservationLinks)
        console.log('[convertReservationLinks] パース結果:', parsed)
        // パース後、型に応じて処理
        if (Array.isArray(parsed)) {
          // 配列形式の場合
          if (parsed.length > 0 && typeof parsed[0] === 'object' && parsed[0] !== null && 'siteName' in parsed[0] && 'url' in parsed[0]) {
            const converted: { [siteName: string]: string } = {}
            parsed.forEach((item: { siteName: string; url: string }) => {
              if (item.siteName && item.url) {
                converted[item.siteName] = item.url
              }
            })
            return converted
          }
          return {}
        } else if (typeof parsed === 'object' && parsed !== null) {
          // オブジェクト形式の場合
          return parsed as { [siteName: string]: string }
        }
        return {}
      } catch (e) {
        console.error('[convertReservationLinks] JSONパースエラー:', e)
        return {}
      }
    }
    
    // 既にオブジェクト形式の場合
    if (!Array.isArray(reservationLinks)) {
      console.log('[convertReservationLinks] オブジェクト形式:', reservationLinks)
      return reservationLinks || {}
    }
    
    // 配列形式の場合（互換性のため）
    if (Array.isArray(reservationLinks) && reservationLinks.length > 0) {
      console.log('[convertReservationLinks] 配列形式、要素数:', reservationLinks.length)
      console.log('[convertReservationLinks] 最初の要素:', reservationLinks[0])
      console.log('[convertReservationLinks] 最初の要素の型:', typeof reservationLinks[0])
      
      // 最初の要素が文字列（JSON文字列）の場合
      if (typeof reservationLinks[0] === 'string') {
        console.log('[convertReservationLinks] 文字列配列を検出、各要素をパース')
        const converted: { [siteName: string]: string } = {}
        // 型ガード: reservationLinksがstring[]であることを明示
        const stringArray: string[] = reservationLinks.filter((item): item is string => typeof item === 'string')
        stringArray.forEach((item: string) => {
          try {
            const parsed = JSON.parse(item)
            if (typeof parsed === 'object' && parsed !== null && 'siteName' in parsed && 'url' in parsed) {
              if (parsed.siteName && parsed.url) {
                converted[parsed.siteName] = parsed.url
              }
            }
          } catch (e) {
            console.error('[convertReservationLinks] パースエラー:', e, 'item:', item)
          }
        })
        console.log('[convertReservationLinks] 変換結果:', converted)
        return converted
      }
      
      // { siteName, url } 形式の配列かどうか確認
      if (typeof reservationLinks[0] === 'object' && reservationLinks[0] !== null && 'siteName' in reservationLinks[0] && 'url' in reservationLinks[0]) {
        const converted: { [siteName: string]: string } = {}
        // 型ガード: reservationLinksがArray<{ siteName: string; url: string }>であることを明示
        const objectArray = reservationLinks as Array<{ siteName: string; url: string }>
        objectArray.forEach((item: { siteName: string; url: string }) => {
          if (item.siteName && item.url) {
            converted[item.siteName] = item.url
          }
        })
        console.log('[convertReservationLinks] 変換結果:', converted)
        return converted
      }
      // 文字列配列の場合は空オブジェクトを返す（互換性のため）
      console.log('[convertReservationLinks] 文字列配列のため空オブジェクトを返す')
      return {}
    }
    
    console.log('[convertReservationLinks] 空配列のため空オブジェクトを返す')
    return {}
  }

  const handleCancel = () => {
    router.push('/dashboard')
  }

  if (isAuthenticated === null || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>読み込み中...</p>
      </div>
    )
  }

  if (error || !storeData) {
    return (
      <PageLayout title="エラー">
        <div className="bg-white rounded-lg shadow-md p-6">
          <p className="text-red-500">{error || '店舗情報が見つかりません'}</p>
          <button
            onClick={() => router.push('/dashboard')}
            className="mt-4 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
          >
            ダッシュボードに戻る
          </button>
        </div>
      </PageLayout>
    )
  }

  return (
    <PageLayout title="店舗情報編集" subtitle="（完了目安：15分）">
      <StoreInfoForm
        storeId={storeData.id}
        initialData={{
          storeName: storeData.store_name || '',
          imageUrls: storeData.image_urls || [],
          imageData: storeData.image_data?.map(item => ({
            ...item,
            category: item.category as ImageCategory
          })),
          menuImageUrls: storeData.menu_image_urls || [],
          menuImageData: storeData.menu_image_data?.map(item => ({
            ...item,
            category: item.category as ImageCategory
          })),
          googleMapLink: storeData.google_map_link || '',
          postalCode: storeData.postal_code || '',
          address1: storeData.address1 || '',
          address2: storeData.address2 || '',
          reservationLinks: convertReservationLinks(storeData.reservation_links),
          businessHours: storeData.business_hours || [],
          tags: storeData.tags || {
            category: [],
            restaurantType: [],
            priceRange: [],
            useCase: [],
            atmosphere: [],
            seatType: [],
            smoking: [],
            payment: [],
            anniversary: [],
            parking: []
          }
        }}
        onCancel={handleCancel}
      />
    </PageLayout>
  )
}

