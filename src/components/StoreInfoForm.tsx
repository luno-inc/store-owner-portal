import { useState, useRef, useEffect } from 'react'
import { supabase } from '../lib/supabase'

interface TimeSlot {
  openTime: string
  closeTime: string
}

interface BusinessHours {
  day: string
  isClosed: boolean
  timeSlots: TimeSlot[]
}

type ImageCategory = 
  | 'food'           // 料理の画像
  | 'drink'          // ドリンクの写真
  | 'interiorFull'   // 内観(全体)
  | 'interiorSeat'   // 内観(座席)
  | 'exterior'       // 外観
  | 'additional'     // 追加画像

interface ImageItem {
  file: File
  preview: string
  category: ImageCategory
}

interface StoreInfo {
  storeName: string
  images: ImageItem[]
  googleMapLink: string
  businessHours: BusinessHours[]
  tags: {
    category: string[]
    restaurantType: string[]
    priceRange: string[]
    useCase: string[]
    atmosphere: string[]
    seatType: string[]
    smoking: string[]
    payment: string[]
    anniversary: string[]
  }
}

// 画像カテゴリの定義
const IMAGE_CATEGORIES = {
  food: {
    label: '料理の画像',
    required: 3,
    max: 3,
    description: '料理の写真を3枚アップロードしてください'
  },
  drink: {
    label: 'ドリンクの写真',
    required: 1,
    max: 1,
    description: 'ドリンクの写真を1枚アップロードしてください'
  },
  interiorFull: {
    label: '内観(全体)',
    required: 1,
    max: 1,
    description: '店内全体の写真を1枚アップロードしてください'
  },
  interiorSeat: {
    label: '内観(座席)',
    required: 2,
    max: 2,
    description: '座席の写真を2枚アップロードしてください'
  },
  exterior: {
    label: '外観',
    required: 1,
    max: 1,
    description: '店舗の外観写真を1枚アップロードしてください'
  },
  additional: {
    label: '追加画像',
    required: 0,
    max: 7,
    description: 'サプライズ、メニュー表、スタッフの様子など（最大7枚）'
  }
} as const

// タグオプションの定義
const TAG_OPTIONS = {
  category: {
    label: '形態',
    options: [
      'レストラン',
      'カフェ',
      'バー／ダイニングバー',
      'テイクアウトあり',
      'テイクアウト専門'
    ]
  },
  restaurantType: {
    label: 'レストランタイプ',
    options: [
      'イタリアン',
      'フレンチ',
      '中華',
      '日本食',
      '韓国',
      'タイ料理',
      'ブラジル料理',
      'スペイン料理',
      'インド料理',
      'トルコ料理',
      'アメリカン',
      'メキシコ料理'
    ]
  },
  priceRange: {
    label: '価格帯（1人あたり目安）',
    options: [
      '〜1,000円',
      '1,000〜2,000円',
      '2,000〜4,000円',
      '4,000〜6,000円',
      '6,000〜10,000円',
      '10,000円〜'
    ]
  },
  useCase: {
    label: '利用シーン',
    options: [
      'おひとりさま',
      'デート',
      '友人と',
      'グループ利用',
      '打ち合わせ・商談',
      '作業・勉強',
      '子連れOK',
      'サクッと短時間利用',
      'ゆっくり長居向き'
    ]
  },
  atmosphere: {
    label: '雰囲気',
    options: [
      '静かめ',
      'にぎやか',
      'カジュアル',
      'おしゃれ',
      '落ち着いた',
      'レトロ',
      '開放的',
      '暗め照明',
      '家庭的'
    ]
  },
  seatType: {
    label: '席タイプ',
    options: [
      '半個室あり',
      '個室あり',
      'カウンターあり',
      'テーブルあり',
      '立食形式のみ',
      'Wi-Fiあり',
      'コンセントあり',
      '静かに作業できる',
      '2時間以上滞在OK / 長居歓迎'
    ]
  },
  smoking: {
    label: '喫煙情報',
    options: [
      '完全禁煙',
      '喫煙専用室あり（ブース）',
      '店外・テラスのみ喫煙可',
      '一部席で喫煙可',
      '全席喫煙可',
      '紙たばこOK',
      '加熱式たばこOK',
      '電子タバコのみ可',
      '席で吸える',
      'ブースのみ喫煙可',
      '外の喫煙スペースあり'
    ]
  },
  payment: {
    label: '支払い方法',
    options: [
      'クレカOK',
      '電子マネーOK',
      'QR決済OK',
      '現金OK'
    ]
  },
  anniversary: {
    label: '記念日',
    options: [
      '記念日プレートあり',
      '記念日演出あり',
      'アニバーサリーコースあり',
      'サプライズ演出サポート',
      'メッセージ入りデザート対応',
      'ホールケーキ手配可',
      '花束の手配可',
      '写真撮影協力（スタッフ撮影）',
      '窓側／特別席の予約可'
    ]
  }
}

const StoreInfoForm = () => {
  const daysOfWeek = ['月', '火', '水', '木', '金', '土', '日']
  
  const [formData, setFormData] = useState<StoreInfo>({
    storeName: '',
    images: [],
    googleMapLink: '',
    businessHours: daysOfWeek.map(day => ({
      day,
      isClosed: false,
      timeSlots: [{ openTime: '09:00', closeTime: '21:00' }]
    })),
    tags: {
      category: [],
      restaurantType: [],
      priceRange: [],
      useCase: [],
      atmosphere: [],
      seatType: [],
      smoking: [],
      payment: [],
      anniversary: []
    }
  })

  const [imageErrors, setImageErrors] = useState<string[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const fileInputRefs = useRef<{ [key in ImageCategory]?: HTMLInputElement }>({})
  const [openTimePicker, setOpenTimePicker] = useState<{ dayIndex: number; slotIndex: number; field: 'openTime' | 'closeTime' } | null>(null)
  const timePickerRef = useRef<HTMLDivElement>(null)
  const [bulkSetting, setBulkSetting] = useState<{
    selectedDays: number[]
    timeSlots: Array<{ openTime: string; closeTime: string }>
    isClosed: boolean
  }>({
    selectedDays: [],
    timeSlots: [{ openTime: '09:00', closeTime: '21:00' }],
    isClosed: false
  })
  const [bulkTimePicker, setBulkTimePicker] = useState<'openTime' | 'closeTime' | null>(null)
  const [bulkTimeSlotIndex, setBulkTimeSlotIndex] = useState<number | null>(null)
  const [configuredDays, setConfiguredDays] = useState<Set<number>>(new Set())

  const handleStoreNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, storeName: e.target.value })
  }

  const handleImageChange = (category: ImageCategory, e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || !category) return

    const selectedFiles = Array.from(files)
    const categoryImages = formData.images.filter(img => img.category === category)
    const categoryInfo = IMAGE_CATEGORIES[category]

    // カテゴリごとの最大数をチェック
    if (categoryImages.length + selectedFiles.length > categoryInfo.max) {
      alert(`${categoryInfo.label}は最大${categoryInfo.max}枚までアップロードできます`)
      return
    }

    // 全体の最大数をチェック
    const totalImages = formData.images.length + selectedFiles.length
    if (totalImages > 15) {
      alert('画像は合計15枚までアップロードできます')
      return
    }

    const newImageItems: ImageItem[] = selectedFiles.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
      category
    }))

    if (newImageItems.length > 0) {
      setFormData({ ...formData, images: [...formData.images, ...newImageItems] })
    }

    // 入力フィールドをリセット
    if (e.target) {
      e.target.value = ''
    }
  }

  const removeImage = (index: number) => {
    const imageToRemove = formData.images[index]
    
    // プレビューURLを解放
    URL.revokeObjectURL(imageToRemove.preview)
    
    const newImages = formData.images.filter((_, i) => i !== index)
    setFormData({ ...formData, images: newImages })
    setImageErrors([])
  }

  const getImagesByCategory = (category: ImageCategory) => {
    return formData.images.filter(img => img.category === category)
  }

  const triggerFileInput = (category: ImageCategory) => {
    const input = fileInputRefs.current[category]
    if (input) {
      input.click()
    }
  }

  // フォーム全体のバリデーション
  const isFormValid = () => {
    // 店舗名チェック
    if (!formData.storeName.trim()) {
      return false
    }

    // 必須画像チェック（8枚）
    const requiredImageCategories = Object.entries(IMAGE_CATEGORIES)
      .filter(([_, info]) => info.required > 0)
    
    for (const [categoryKey, categoryInfo] of requiredImageCategories) {
      const category = categoryKey as ImageCategory
      const count = getImagesByCategory(category).length
      if (count < categoryInfo.required) {
        return false
      }
    }

    // Google Mapリンクチェック
    if (!formData.googleMapLink.trim()) {
      return false
    }

    // 営業時間チェック
    const hasInvalidHours = formData.businessHours.some(
      hours => {
        if (hours.isClosed) {
          return false
        }
        return hours.timeSlots.some(slot => !slot.openTime || !slot.closeTime)
      }
    )
    if (hasInvalidHours) {
      return false
    }

    // タグチェック（各カテゴリで1つ以上必須）
    for (const [key] of Object.entries(TAG_OPTIONS)) {
      // レストランタイプは、レストランが選択されている場合のみ必須
      if (key === 'restaurantType') {
        const isRestaurantSelected = formData.tags.category.includes('レストラン')
        if (isRestaurantSelected) {
          const tagCount = formData.tags.restaurantType?.length || 0
          if (tagCount === 0) {
            return false
          }
        }
        continue
      }
      
      const tagCount = formData.tags[key as keyof typeof TAG_OPTIONS]?.length || 0
      if (tagCount === 0) {
        return false
      }
    }

    return true
  }

  const handleGoogleMapLinkChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, googleMapLink: e.target.value })
  }

  const handleBusinessHoursChange = (dayIndex: number, slotIndex: number, field: 'openTime' | 'closeTime', value: string) => {
    const newBusinessHours = [...formData.businessHours]
    const newTimeSlots = [...newBusinessHours[dayIndex].timeSlots]
    newTimeSlots[slotIndex] = {
      ...newTimeSlots[slotIndex],
      [field]: value
    }
    newBusinessHours[dayIndex] = {
      ...newBusinessHours[dayIndex],
      timeSlots: newTimeSlots
    }
    setFormData({ ...formData, businessHours: newBusinessHours })
  }

  const handleClosedToggle = (dayIndex: number) => {
    const newBusinessHours = [...formData.businessHours]
    newBusinessHours[dayIndex] = {
      ...newBusinessHours[dayIndex],
      isClosed: !newBusinessHours[dayIndex].isClosed
    }
    setFormData({ ...formData, businessHours: newBusinessHours })
  }

  const addTimeSlot = (dayIndex: number) => {
    const newBusinessHours = [...formData.businessHours]
    newBusinessHours[dayIndex] = {
      ...newBusinessHours[dayIndex],
      timeSlots: [...newBusinessHours[dayIndex].timeSlots, { openTime: '09:00', closeTime: '21:00' }]
    }
    setFormData({ ...formData, businessHours: newBusinessHours })
  }

  const removeTimeSlot = (dayIndex: number, slotIndex: number) => {
    const newBusinessHours = [...formData.businessHours]
    const newTimeSlots = newBusinessHours[dayIndex].timeSlots.filter((_, i) => i !== slotIndex)
    // 最低1つは残す
    if (newTimeSlots.length === 0) {
      return
    }
    newBusinessHours[dayIndex] = {
      ...newBusinessHours[dayIndex],
      timeSlots: newTimeSlots
    }
    setFormData({ ...formData, businessHours: newBusinessHours })
  }

  // 時間選択の時と分の配列を生成
  const hourOptions = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'))
  const minuteOptions = Array.from({ length: 12 }, (_, i) => (i * 5).toString().padStart(2, '0')) // 5分刻み

  // 時間文字列を時と分に分割
  const parseTime = (time: string) => {
    const [hour, minute] = time.split(':')
    return { hour: hour || '09', minute: minute || '00' }
  }

  // 時と分を結合して時間文字列に変換
  const formatTime = (hour: string, minute: string) => {
    return `${hour}:${minute}`
  }

  // カスタム時間ピッカーを開く
  const handleOpenTimePicker = (dayIndex: number, slotIndex: number, field: 'openTime' | 'closeTime') => {
    setOpenTimePicker({ dayIndex, slotIndex, field })
  }

  // カスタム時間ピッカーを閉じる
  const handleCloseTimePicker = () => {
    setOpenTimePicker(null)
    setBulkTimePicker(null)
    setBulkTimeSlotIndex(null)
  }

  // 時間を更新（時または分をクリックしたときに呼ばれる）
  const handleTimeChange = (hour: string, minute: string) => {
    if (openTimePicker) {
      const newTime = formatTime(hour, minute)
      handleBusinessHoursChange(openTimePicker.dayIndex, openTimePicker.slotIndex, openTimePicker.field, newTime)
      handleCloseTimePicker()
    } else if (bulkTimePicker && bulkTimeSlotIndex !== null) {
      const newTime = formatTime(hour, minute)
      const newTimeSlots = [...bulkSetting.timeSlots]
      newTimeSlots[bulkTimeSlotIndex] = {
        ...newTimeSlots[bulkTimeSlotIndex],
        [bulkTimePicker]: newTime
      }
      setBulkSetting({
        ...bulkSetting,
        timeSlots: newTimeSlots
      })
      setBulkTimePicker(null)
      setBulkTimeSlotIndex(null)
    }
  }

  // 時を選択したとき
  const handleHourSelect = (hour: string) => {
    if (openTimePicker) {
      const slot = formData.businessHours[openTimePicker.dayIndex].timeSlots[openTimePicker.slotIndex]
      const currentTime = parseTime(openTimePicker.field === 'openTime' ? slot.openTime : slot.closeTime)
      handleTimeChange(hour, currentTime.minute)
    } else if (bulkTimePicker && bulkTimeSlotIndex !== null) {
      const slot = bulkSetting.timeSlots[bulkTimeSlotIndex]
      const currentTime = parseTime(bulkTimePicker === 'openTime' ? slot.openTime : slot.closeTime)
      handleTimeChange(hour, currentTime.minute)
    }
  }

  // 分を選択したとき
  const handleMinuteSelect = (minute: string) => {
    if (openTimePicker) {
      const slot = formData.businessHours[openTimePicker.dayIndex].timeSlots[openTimePicker.slotIndex]
      const currentTime = parseTime(openTimePicker.field === 'openTime' ? slot.openTime : slot.closeTime)
      handleTimeChange(currentTime.hour, minute)
    } else if (bulkTimePicker && bulkTimeSlotIndex !== null) {
      const slot = bulkSetting.timeSlots[bulkTimeSlotIndex]
      const currentTime = parseTime(bulkTimePicker === 'openTime' ? slot.openTime : slot.closeTime)
      handleTimeChange(currentTime.hour, minute)
    }
  }

  // 一括設定: 曜日選択のトグル
  const toggleBulkDay = (dayIndex: number) => {
    if (bulkSetting.selectedDays.includes(dayIndex)) {
      setBulkSetting({
        ...bulkSetting,
        selectedDays: bulkSetting.selectedDays.filter(d => d !== dayIndex)
      })
    } else {
      setBulkSetting({
        ...bulkSetting,
        selectedDays: [...bulkSetting.selectedDays, dayIndex]
      })
    }
  }

  // 一括設定: 適用
  const applyBulkSetting = () => {
    if (bulkSetting.selectedDays.length === 0) {
      alert('適用する曜日を選択してください')
      return
    }

    const newBusinessHours = [...formData.businessHours]
    const newConfiguredDays = new Set(configuredDays)
    
    bulkSetting.selectedDays.forEach(dayIndex => {
      newBusinessHours[dayIndex] = {
        ...newBusinessHours[dayIndex],
        isClosed: bulkSetting.isClosed,
        timeSlots: bulkSetting.isClosed 
          ? [{ openTime: '09:00', closeTime: '21:00' }]
          : [...bulkSetting.timeSlots]
      }
      newConfiguredDays.add(dayIndex)
    })

    setFormData({ ...formData, businessHours: newBusinessHours })
    setConfiguredDays(newConfiguredDays)
    // 適用後、選択をクリア（オプション）
    setBulkSetting({
      selectedDays: [],
      timeSlots: [{ openTime: '09:00', closeTime: '21:00' }],
      isClosed: false
    })
  }

  // 一括設定: 時間帯を追加
  const addBulkTimeSlot = () => {
    setBulkSetting({
      ...bulkSetting,
      timeSlots: [...bulkSetting.timeSlots, { openTime: '09:00', closeTime: '21:00' }]
    })
  }

  // 一括設定: 時間帯を削除
  const removeBulkTimeSlot = (slotIndex: number) => {
    if (bulkSetting.timeSlots.length <= 1) return
    const newTimeSlots = bulkSetting.timeSlots.filter((_, idx) => idx !== slotIndex)
    setBulkSetting({
      ...bulkSetting,
      timeSlots: newTimeSlots
    })
  }

  // 適用済みかどうかを判定（適用した場合に表示）
  const isDayConfigured = (dayIndex: number) => {
    return configuredDays.has(dayIndex)
  }

  // 外側をクリック/タップしたときにピッカーを閉じる
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (timePickerRef.current && !timePickerRef.current.contains(event.target as Node)) {
        if (openTimePicker) {
        handleCloseTimePicker()
        }
        if (bulkTimePicker) {
          setBulkTimePicker(null)
          setBulkTimeSlotIndex(null)
        }
      }
    }

    if (openTimePicker || bulkTimePicker) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('touchstart', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('touchstart', handleClickOutside)
    }
  }, [openTimePicker, bulkTimePicker, bulkTimeSlotIndex])

  // タグ選択ハンドラー
  const handleTagChange = (category: keyof typeof TAG_OPTIONS, tag: string) => {
    setFormData(prev => {
      const currentTags = prev.tags[category] || []
      const isSelected = currentTags.includes(tag)
      
      // レストランが選択解除された場合、レストランタイプもクリア
      if (category === 'category' && tag === 'レストラン' && isSelected) {
        return {
          ...prev,
          tags: {
            ...prev.tags,
            category: currentTags.filter(t => t !== tag),
            restaurantType: []
          }
        }
      }
      
      // 価格帯は唯一選択
      if (category === 'priceRange') {
        if (isSelected) {
          // 既に選択されている場合は解除
          return {
            ...prev,
            tags: {
              ...prev.tags,
              [category]: []
            }
          }
        } else {
          // 新しく選択する場合は、その1つだけを選択
          return {
            ...prev,
            tags: {
              ...prev.tags,
              [category]: [tag]
            }
          }
        }
      }
      
      // その他のカテゴリは複数選択
      return {
        ...prev,
        tags: {
          ...prev.tags,
          [category]: isSelected
            ? currentTags.filter(t => t !== tag)
            : [...currentTags, tag]
        }
      }
    })
  }

  const uploadImages = async (images: ImageItem[]): Promise<string[]> => {
    const uploadedUrls: string[] = []
    
    for (let i = 0; i < images.length; i++) {
      const imageItem = images[i]
      const file = imageItem.file
      const fileExt = file.name.split('.').pop()
      const fileName = `${Date.now()}_${i}.${fileExt}`
      const filePath = `store-images/${fileName}`

      // Supabase Storageに画像をアップロード
      const { data, error } = await supabase.storage
        .from('store-images')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        })

      if (error) {
        console.error('画像アップロードエラー:', error)
        throw new Error(`画像のアップロードに失敗しました: ${file.name}`)
      }

      // 公開URLを取得
      const { data: urlData } = supabase.storage
        .from('store-images')
        .getPublicUrl(filePath)

      if (urlData?.publicUrl) {
        uploadedUrls.push(urlData.publicUrl)
      }
    }

    return uploadedUrls
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // バリデーション
    if (!formData.storeName.trim()) {
      alert('店舗名を入力してください')
      return
    }

    // 必須画像のバリデーション
    const missingCategories: string[] = []
    Object.entries(IMAGE_CATEGORIES).forEach(([categoryKey, categoryInfo]) => {
      const category = categoryKey as ImageCategory
      if (categoryInfo.required > 0) {
        const count = getImagesByCategory(category).length
        if (count < categoryInfo.required) {
          missingCategories.push(`${categoryInfo.label}: ${count}/${categoryInfo.required}枚`)
        }
      }
    })

    if (missingCategories.length > 0) {
      alert(`必須画像が不足しています:\n${missingCategories.join('\n')}`)
      return
    }

    if (formData.images.length === 0) {
      alert('店舗画像をアップロードしてください')
      return
    }

    if (!formData.googleMapLink.trim()) {
      alert('Google Mapのリンクを入力してください')
      return
    }

    // 営業時間のバリデーション
    const hasInvalidHours = formData.businessHours.some(
      hours => {
        if (hours.isClosed) {
          return false // 終日閉店の場合はバリデーション不要
        }
        return hours.timeSlots.some(slot => !slot.openTime || !slot.closeTime)
      }
    )
    if (hasInvalidHours) {
      alert('全ての曜日の営業時間を入力してください（終日閉店の場合は「終日閉店」を選択してください）')
      return
    }

    // タグのバリデーション（各カテゴリで1つ以上必須）
    const missingTags: string[] = []
    Object.entries(TAG_OPTIONS).forEach(([key, { label }]) => {
      // レストランタイプは、レストランが選択されている場合のみ必須
      if (key === 'restaurantType') {
        const isRestaurantSelected = formData.tags.category.includes('レストラン')
        if (isRestaurantSelected) {
          const tagCount = formData.tags.restaurantType?.length || 0
          if (tagCount === 0) {
            missingTags.push(label)
          }
        }
        return
      }
      
      // 記念日は任意
      if (key === 'anniversary') {
        return
      }
      
      const tagCount = formData.tags[key as keyof typeof TAG_OPTIONS]?.length || 0
      if (tagCount === 0) {
        missingTags.push(label)
      }
    })

    if (missingTags.length > 0) {
      alert(`タグが未選択の項目があります:\n${missingTags.join('\n')}`)
      return
    }

    setIsSubmitting(true)

    try {
      // 画像をアップロード
      const imageUrls = await uploadImages(formData.images)
      
      // 店舗情報をデータベースに保存
      const { data: storeData, error: storeError } = await supabase
        .from('stores')
        .insert({
          store_name: formData.storeName,
          thumbnail_image_url: imageUrls[0], // 1枚目がサムネイル
          image_urls: imageUrls,
          google_map_link: formData.googleMapLink,
          business_hours: formData.businessHours,
          tags: formData.tags,
          created_at: new Date().toISOString()
        })
        .select()

      if (storeError) {
        console.error('店舗情報の保存エラー:', storeError)
        throw new Error('店舗情報の保存に失敗しました')
      }

      alert('店舗情報を保存しました！')
      
      // プレビューURLを解放
      formData.images.forEach(img => URL.revokeObjectURL(img.preview))
      
      // フォームをリセット
      setFormData({
        storeName: '',
        images: [],
        googleMapLink: '',
        businessHours: daysOfWeek.map(day => ({
          day,
          isClosed: false,
          timeSlots: [{ openTime: '09:00', closeTime: '21:00' }]
        })),
        tags: {
          category: [],
          priceRange: [],
          useCase: [],
          atmosphere: [],
          seatType: [],
          smoking: [],
          payment: [],
          anniversary: []
        }
      })
      
      // ファイル入力をリセット
      Object.values(fileInputRefs.current).forEach(input => {
        if (input) {
          input.value = ''
      }
      })
    } catch (error) {
      console.error('保存エラー:', error)
      alert(error instanceof Error ? error.message : '保存に失敗しました')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white shadow-md rounded-lg p-6 space-y-6">
      {/* 基本情報入力セクション */}
      <div className="space-y-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">基本情報入力</h3>
        
        {/* 店舗名 */}
      <div>
        <label htmlFor="storeName" className="block text-sm font-medium text-gray-700 mb-2">
          店舗名 <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          id="storeName"
          value={formData.storeName}
          onChange={handleStoreNameChange}
          required
          className="w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder="店舗名を入力してください"
        />
      </div>

      {/* 店舗画像 */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          店舗画像 <span className="text-red-500">*</span>
          <span className="text-gray-500 text-xs ml-2">(必須8枚 + 追加最大7枚 = 合計8~15枚)</span>
        </label>
        <div className="space-y-4">
          {imageErrors.length > 0 && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
              <ul className="list-disc list-inside space-y-1">
                {imageErrors.map((error, index) => (
                  <li key={index} className="text-sm">{error}</li>
                ))}
              </ul>
            </div>
          )}

          {/* ファイル入力（各カテゴリ用） */}
          {Object.entries(IMAGE_CATEGORIES).map(([categoryKey, categoryInfo]) => {
            const category = categoryKey as ImageCategory
            return (
              <input
                key={category}
                type="file"
                ref={(el) => {
                  if (el) {
                    fileInputRefs.current[category] = el
                  }
                }}
                onChange={(e) => handleImageChange(category, e)}
                accept="image/*"
                multiple={category === 'food' || category === 'interiorSeat'}
                className="hidden"
              />
            )
          })}

          {/* 必須カテゴリ（一行目） */}
          <div className="space-y-2">
            <div className="bg-purple-100 rounded-t-lg px-4 py-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-purple-700">必須画像</h3>
                <span className="text-xs text-purple-600">8枚必須</span>
            </div>
            </div>
            <div className="bg-white border border-gray-200 rounded-b-lg shadow-sm p-4">
              <p className="text-xs text-gray-500 mb-3">
                料理3枚、ドリンク1枚、内観全体1枚、内観座席2枚、外観1枚
              </p>
              <div className="overflow-x-auto">
              <div className="flex gap-4 pb-2" style={{ minWidth: 'min-content' }}>
                {Object.entries(IMAGE_CATEGORIES)
                  .filter(([_, info]) => info.required > 0)
                  .flatMap(([categoryKey, categoryInfo]) => {
                    const category = categoryKey as ImageCategory
                    const categoryImages = getImagesByCategory(category)
                    const slots: Array<{ category: ImageCategory; slotIndex: number; imageItem?: ImageItem }> = []
                    
                    // 必須枚数分のスロットを作成
                    for (let i = 0; i < categoryInfo.required; i++) {
                      slots.push({
                        category,
                        slotIndex: i,
                        imageItem: categoryImages[i]
                      })
                    }
                    
                    return slots.map((slot, idx) => {
                      const globalIndex = slot.imageItem 
                        ? formData.images.findIndex(img => img === slot.imageItem)
                        : -1
                      
                      return (
                        <div key={`${slot.category}-${slot.slotIndex}`} className="flex-shrink-0">
                          {slot.imageItem ? (
                            <div className="relative group overflow-visible">
                              {globalIndex === 0 && (
                                <div className="absolute -top-2 -left-2 bg-blue-500 text-white text-xs px-2 py-1 rounded z-10 whitespace-nowrap">
                      サムネイル
                    </div>
                  )}
                              <div className="w-32 h-32 relative overflow-visible">
                  <img
                                  src={slot.imageItem.preview}
                                  alt={`${categoryInfo.label} ${slot.slotIndex + 1}`}
                                  className="w-full h-full aspect-square object-cover rounded-md border border-gray-300"
                  />
                  <button
                    type="button"
                                  onClick={() => removeImage(globalIndex)}
                                  className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-xs"
                  >
                    ×
                  </button>
                </div>
            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => triggerFileInput(slot.category)}
                              className="w-32 h-32 flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-md hover:border-blue-500 hover:bg-blue-50 transition-colors"
                            >
                              <svg
                                className="w-12 h-12 text-gray-400"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M12 4v16m8-8H4"
                                />
                              </svg>
                              <span className="text-xs text-gray-500 mt-1">{categoryInfo.label}</span>
                            </button>
                          )}
                        </div>
                      )
                    })
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* 任意カテゴリ（二行目） */}
          <div className="space-y-2">
            <div className="bg-blue-100 rounded-t-lg px-4 py-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-blue-700">追加画像</h3>
                <span className="text-xs text-blue-600">最大7枚</span>
              </div>
            </div>
            <div className="bg-white border border-gray-200 rounded-b-lg shadow-sm p-4">
              <p className="text-xs text-gray-500 mb-3">
                サプライズ、メニュー表、スタッフの様子など
              </p>
              <div className="overflow-x-auto">
              <div className="flex gap-4 pb-2" style={{ minWidth: 'min-content' }}>
                {(() => {
                  const additionalCategory: ImageCategory = 'additional'
                  const additionalImages = getImagesByCategory(additionalCategory)
                  const maxAdditional = IMAGE_CATEGORIES.additional.max
                  const slots: Array<{ imageItem?: ImageItem; index: number }> = []
                  
                  // アップロード済み画像 + 1つの追加ボタン
                  additionalImages.forEach((img, idx) => {
                    slots.push({ imageItem: img, index: idx })
                  })
                  
                  // 最大枚数に達していない場合、最後にボタンを追加
                  if (additionalImages.length < maxAdditional) {
                    slots.push({ index: additionalImages.length })
                  }
                  
                  return slots.map((slot, idx) => {
                    const globalIndex = slot.imageItem 
                      ? formData.images.findIndex(img => img === slot.imageItem)
                      : -1
                    
                    return (
                      <div key={`additional-${slot.index}`} className="flex-shrink-0">
                        {slot.imageItem ? (
                          <div className="relative group overflow-visible">
                            <div className="w-32 h-32 relative overflow-visible">
                              <img
                                src={slot.imageItem.preview}
                                alt={`追加画像 ${slot.index + 1}`}
                                className="w-full h-full aspect-square object-cover rounded-md border border-gray-300"
                              />
                              <button
                                type="button"
                                onClick={() => removeImage(globalIndex)}
                                className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-xs"
                              >
                                ×
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => triggerFileInput(additionalCategory)}
                            className="w-32 h-32 flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-md hover:border-blue-500 hover:bg-blue-50 transition-colors"
                          >
                            <svg
                              className="w-12 h-12 text-gray-400"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M12 4v16m8-8H4"
                              />
                            </svg>
                          </button>
                        )}
                      </div>
                    )
                  })
                })()}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Google Mapリンク */}
      <div>
        <label htmlFor="googleMapLink" className="block text-sm font-medium text-gray-700 mb-2">
          Google Mapのリンク <span className="text-red-500">*</span>
        </label>
        <input
          type="url"
          id="googleMapLink"
          value={formData.googleMapLink}
          onChange={handleGoogleMapLinkChange}
          required
          className="w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder="https://maps.google.com/..."
        />
      </div>
      </div>

      {/* 営業時間 */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          営業時間 <span className="text-red-500">*</span>
        </label>
        
        {/* 一括入力欄（常に表示） */}
        <div className="mb-6 p-4 bg-gray-50 rounded-lg space-y-4">
          <div>
            <p className="text-sm font-medium text-gray-700 mb-3">曜日を選択して一括設定</p>
            <div className="flex flex-wrap gap-2">
          {formData.businessHours.map((hours, dayIndex) => (
                <button
                  key={dayIndex}
                  type="button"
                  onClick={() => toggleBulkDay(dayIndex)}
                  className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                    bulkSetting.selectedDays.includes(dayIndex)
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-700 ring-1 ring-inset ring-gray-300 hover:bg-blue-50 hover:ring-blue-300'
                  }`}
                >
                  {hours.day}曜日
                </button>
              ))}
            </div>
          </div>

          {bulkSetting.selectedDays.length > 0 && (
            <>
              {/* 終日閉店を時間UIの上部に配置 */}
              <div className="pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <span className="text-sm text-gray-700">終日閉店</span>
                  <div className="relative">
                    <input
                      type="checkbox"
                      checked={bulkSetting.isClosed}
                      onChange={(e) => setBulkSetting({ ...bulkSetting, isClosed: e.target.checked })}
                      className="sr-only"
                    />
                    <div className={`w-11 h-6 rounded-full transition-colors ${
                      bulkSetting.isClosed ? 'bg-red-500' : 'bg-gray-300'
                    }`}>
                      <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                        bulkSetting.isClosed ? 'translate-x-5' : 'translate-x-0'
                      }`}></div>
                    </div>
                  </div>
                </label>
              </div>

              {/* 時間選択、適用を横に並べる */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-2 pt-2">
                {!bulkSetting.isClosed && (
                  <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                    {bulkSetting.timeSlots.map((slot, slotIndex) => (
                      <div key={slotIndex} className="flex items-center gap-2 flex-1 sm:flex-initial">
                        {slotIndex > 0 && (
                          <div className="h-6 w-px bg-gray-300"></div>
                        )}
                        {/* 開始時間 */}
                        <div className="relative flex-1 sm:w-24">
                          <button
                            type="button"
                            onClick={() => {
                              setBulkTimePicker('openTime')
                              setBulkTimeSlotIndex(slotIndex)
                            }}
                            className="w-full px-2 sm:px-3 py-1.5 pr-8 sm:pr-10 rounded-lg shadow-sm bg-white hover:shadow-md transition-all text-left focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1 text-sm"
                          >
                            <span className="text-gray-900 font-medium">{slot.openTime}</span>
                          </button>
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    {bulkTimePicker === 'openTime' && bulkTimeSlotIndex === slotIndex && (
                            <div
                              ref={timePickerRef}
                              className="fixed sm:absolute top-auto sm:top-full left-0 sm:left-0 right-0 sm:right-auto bottom-0 sm:bottom-auto mt-0 sm:mt-1 w-full sm:w-80 max-w-sm sm:max-w-none mx-auto sm:mx-0 bg-white rounded-t-2xl sm:rounded-xl shadow-2xl border border-gray-200 z-50 overflow-hidden"
                            >
                              <div className="p-3 sm:p-4 bg-gradient-to-r from-blue-500 to-blue-600">
                                <h3 className="text-white font-semibold text-sm sm:text-base">開始時間を選択</h3>
                              </div>
                              <div className="p-3 sm:p-4 max-h-[60vh] sm:max-h-none overflow-y-auto">
                                <div className="flex gap-3 sm:gap-4 justify-center">
                                  <div className="flex-1 min-w-0">
                                    <label className="block text-xs font-medium text-gray-700 mb-2">時</label>
                                    <div className="border border-gray-200 rounded-lg overflow-hidden max-h-48 sm:max-h-64 overflow-y-auto">
                                      {hourOptions.map((hour) => {
                                        const currentTime = parseTime(slot.openTime)
                                        const isSelected = hour === currentTime.hour
                                        return (
                                          <button
                                            key={hour}
                                            type="button"
                                            onClick={() => handleHourSelect(hour)}
                                            className={`w-full px-3 sm:px-4 py-2.5 sm:py-2 text-sm sm:text-base transition-colors touch-manipulation ${
                                              isSelected
                                                ? 'bg-blue-500 text-white font-semibold'
                                                : 'bg-white text-gray-700 hover:bg-blue-50 active:bg-blue-100'
                                            }`}
                                          >
                                            {hour}
                                          </button>
                                        )
                                      })}
                                    </div>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <label className="block text-xs font-medium text-gray-700 mb-2">分</label>
                                    <div className="border border-gray-200 rounded-lg overflow-hidden max-h-48 sm:max-h-64 overflow-y-auto">
                                      {minuteOptions.map((minute) => {
                                        const currentTime = parseTime(slot.openTime)
                                        const isSelected = minute === currentTime.minute
                                        return (
                                          <button
                                            key={minute}
                                            type="button"
                                            onClick={() => handleMinuteSelect(minute)}
                                            className={`w-full px-3 sm:px-4 py-2.5 sm:py-2 text-sm sm:text-base transition-colors touch-manipulation ${
                                              isSelected
                                                ? 'bg-blue-500 text-white font-semibold'
                                                : 'bg-white text-gray-700 hover:bg-blue-50 active:bg-blue-100'
                                            }`}
                                          >
                                            {minute}
                                          </button>
                                        )
                                      })}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                        <span className="text-gray-500 text-sm">〜</span>
                        {/* 終了時間 */}
                        <div className="relative flex-1 sm:w-24">
                          <button
                            type="button"
                            onClick={() => {
                              setBulkTimePicker('closeTime')
                              setBulkTimeSlotIndex(slotIndex)
                            }}
                            className="w-full px-2 sm:px-3 py-1.5 pr-8 sm:pr-10 rounded-lg shadow-sm bg-white hover:shadow-md transition-all text-left focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1 text-sm"
                          >
                            <span className="text-gray-900 font-medium">{slot.closeTime}</span>
                          </button>
                          <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
                            <svg className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          </div>
                          {bulkTimePicker === 'closeTime' && bulkTimeSlotIndex === slotIndex && (
                            <div
                              ref={timePickerRef}
                              className="fixed sm:absolute top-auto sm:top-full left-0 sm:left-0 right-0 sm:right-auto bottom-0 sm:bottom-auto mt-0 sm:mt-1 w-full sm:w-80 max-w-sm sm:max-w-none mx-auto sm:mx-0 bg-white rounded-t-2xl sm:rounded-xl shadow-2xl border border-gray-200 z-50 overflow-hidden"
                            >
                              <div className="p-3 sm:p-4 bg-gradient-to-r from-blue-500 to-blue-600">
                                <h3 className="text-white font-semibold text-sm sm:text-base">終了時間を選択</h3>
                              </div>
                              <div className="p-3 sm:p-4 max-h-[60vh] sm:max-h-none overflow-y-auto">
                                <div className="flex gap-3 sm:gap-4 justify-center">
                                  <div className="flex-1 min-w-0">
                                    <label className="block text-xs font-medium text-gray-700 mb-2">時</label>
                                    <div className="border border-gray-200 rounded-lg overflow-hidden max-h-48 sm:max-h-64 overflow-y-auto">
                                      {hourOptions.map((hour) => {
                                        const currentTime = parseTime(slot.closeTime)
                                        const isSelected = hour === currentTime.hour
                                        return (
                                          <button
                                            key={hour}
                                            type="button"
                                            onClick={() => handleHourSelect(hour)}
                                            className={`w-full px-3 sm:px-4 py-2.5 sm:py-2 text-sm sm:text-base transition-colors touch-manipulation ${
                                              isSelected
                                                ? 'bg-blue-500 text-white font-semibold'
                                                : 'bg-white text-gray-700 hover:bg-blue-50 active:bg-blue-100'
                                            }`}
                                          >
                                            {hour}
                                          </button>
                                        )
                                      })}
                                    </div>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <label className="block text-xs font-medium text-gray-700 mb-2">分</label>
                                    <div className="border border-gray-200 rounded-lg overflow-hidden max-h-48 sm:max-h-64 overflow-y-auto">
                                      {minuteOptions.map((minute) => {
                                        const currentTime = parseTime(slot.closeTime)
                                        const isSelected = minute === currentTime.minute
                                        return (
                                          <button
                                            key={minute}
                                            type="button"
                                            onClick={() => handleMinuteSelect(minute)}
                                            className={`w-full px-3 sm:px-4 py-2.5 sm:py-2 text-sm sm:text-base transition-colors touch-manipulation ${
                                              isSelected
                                                ? 'bg-blue-500 text-white font-semibold'
                                                : 'bg-white text-gray-700 hover:bg-blue-50 active:bg-blue-100'
                                            }`}
                                          >
                                            {minute}
                                          </button>
                                        )
                                      })}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                        {bulkSetting.timeSlots.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeBulkTimeSlot(slotIndex)}
                            className="px-2 py-1 text-xs text-red-600 hover:text-red-700 font-medium hover:bg-red-50 rounded flex-shrink-0"
                          >
                            削除
                          </button>
                        )}
                      </div>
                    ))}
                    {bulkSetting.timeSlots.length < 2 && (
                      <button
                        type="button"
                        onClick={addBulkTimeSlot}
                        className="px-2 py-1.5 text-xs text-blue-600 hover:text-blue-700 font-medium hover:bg-blue-50 rounded flex-shrink-0"
                      >
                        + 時間帯を追加
                      </button>
                    )}
                  </div>
                )}
                <button
                  type="button"
                  onClick={applyBulkSetting}
                  className="px-3 sm:px-4 py-1.5 sm:py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium text-sm flex-shrink-0"
                >
                  適用
                </button>
              </div>
            </>
          )}
        </div>

        {/* 適用済みの曜日を個別表示（横線で区切り） */}
        <div className="space-y-0">
          {formData.businessHours.map((hours, dayIndex) => {
            if (!isDayConfigured(dayIndex)) return null
            
            // 適用済みの曜日のうち、最初のものを取得
            const configuredDays = formData.businessHours
              .map((h, idx) => ({ hours: h, idx }))
              .filter(({ hours: h, idx }) => isDayConfigured(idx))
            const isFirstConfigured = configuredDays[0]?.idx === dayIndex
            
            return (
              <div key={dayIndex}>
                {!isFirstConfigured && (
                  <div className="border-t border-gray-300 my-3"></div>
                )}
                <div className="space-y-3 pb-3">
              <div className="flex items-center gap-3">
                    <div className="text-sm font-medium text-gray-700">
                  {hours.day}曜日
                </div>
                {/* 終日閉店トグルスイッチ */}
                <label className="flex items-center gap-2 cursor-pointer">
                  <span className="text-sm text-gray-700">終日閉店</span>
                  <div className="relative">
                    <input
                      type="checkbox"
                      checked={hours.isClosed}
                      onChange={() => handleClosedToggle(dayIndex)}
                      className="sr-only"
                    />
                    <div className={`w-11 h-6 rounded-full transition-colors ${
                      hours.isClosed ? 'bg-red-500' : 'bg-gray-300'
                    }`}>
                      <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                        hours.isClosed ? 'translate-x-5' : 'translate-x-0'
                      }`}></div>
                    </div>
                  </div>
                </label>
              </div>
              
              {!hours.isClosed && (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  {hours.timeSlots.map((slot, slotIndex) => (
                        <div key={slotIndex} className="flex items-center gap-2 flex-1 sm:flex-initial">
                          {slotIndex > 0 && (
                            <div className="h-6 w-px bg-gray-300"></div>
                          )}
                        {/* 開始時間 */}
                          <div className="relative flex-1 sm:w-24">
                        <button
                          type="button"
                          onClick={() => handleOpenTimePicker(dayIndex, slotIndex, 'openTime')}
                              className="w-full px-2 sm:px-3 py-1.5 pr-8 sm:pr-10 rounded-lg shadow-sm bg-white hover:shadow-md transition-all text-left focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1 text-sm"
                        >
                          <span className="text-gray-900 font-medium">{slot.openTime}</span>
                        </button>
                        <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
                              <svg className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        {/* カスタム時間ピッカー */}
                        {openTimePicker?.dayIndex === dayIndex && openTimePicker?.slotIndex === slotIndex && openTimePicker?.field === 'openTime' && (
                          <div
                            ref={timePickerRef}
                            className="fixed sm:absolute top-auto sm:top-full left-0 sm:left-0 right-0 sm:right-auto bottom-0 sm:bottom-auto mt-0 sm:mt-1 w-full sm:w-80 max-w-sm sm:max-w-none mx-auto sm:mx-0 bg-white rounded-t-2xl sm:rounded-xl shadow-2xl border border-gray-200 z-50 overflow-hidden"
                          >
                            <div className="p-3 sm:p-4 bg-gradient-to-r from-blue-500 to-blue-600">
                              <h3 className="text-white font-semibold text-sm sm:text-base">開始時間を選択</h3>
                            </div>
                            <div className="p-3 sm:p-4 max-h-[60vh] sm:max-h-none overflow-y-auto">
                              <div className="flex gap-3 sm:gap-4 justify-center">
                                {/* 時選択 */}
                                <div className="flex-1 min-w-0">
                                  <label className="block text-xs font-medium text-gray-700 mb-2">時</label>
                                  <div className="border border-gray-200 rounded-lg overflow-hidden max-h-48 sm:max-h-64 overflow-y-auto">
                                    {hourOptions.map((hour) => {
                                      const currentTime = parseTime(slot.openTime)
                                      const isSelected = hour === currentTime.hour
                                      return (
                                        <button
                                          key={hour}
                                          type="button"
                                          onClick={() => handleHourSelect(hour)}
                                          className={`w-full px-3 sm:px-4 py-2.5 sm:py-2 text-sm sm:text-base transition-colors touch-manipulation ${
                                            isSelected
                                              ? 'bg-blue-500 text-white font-semibold'
                                              : 'bg-white text-gray-700 hover:bg-blue-50 active:bg-blue-100'
                                          }`}
                                        >
                                          {hour}
                                        </button>
                                      )
                                    })}
                                  </div>
                                </div>
                                {/* 分選択 */}
                                <div className="flex-1 min-w-0">
                                  <label className="block text-xs font-medium text-gray-700 mb-2">分</label>
                                  <div className="border border-gray-200 rounded-lg overflow-hidden max-h-48 sm:max-h-64 overflow-y-auto">
                                    {minuteOptions.map((minute) => {
                                      const currentTime = parseTime(slot.openTime)
                                      const isSelected = minute === currentTime.minute
                                      return (
                                        <button
                                          key={minute}
                                          type="button"
                                          onClick={() => handleMinuteSelect(minute)}
                                          className={`w-full px-3 sm:px-4 py-2.5 sm:py-2 text-sm sm:text-base transition-colors touch-manipulation ${
                                            isSelected
                                              ? 'bg-blue-500 text-white font-semibold'
                                              : 'bg-white text-gray-700 hover:bg-blue-50 active:bg-blue-100'
                                          }`}
                                        >
                                          {minute}
                                        </button>
                                      )
                                    })}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                          <span className="text-gray-500 text-sm">〜</span>
                      {/* 終了時間 */}
                          <div className="relative flex-1 sm:w-24">
                        <button
                          type="button"
                          onClick={() => handleOpenTimePicker(dayIndex, slotIndex, 'closeTime')}
                              className="w-full px-2 sm:px-3 py-1.5 pr-8 sm:pr-10 rounded-lg shadow-sm bg-white hover:shadow-md transition-all text-left focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1 text-sm"
                        >
                          <span className="text-gray-900 font-medium">{slot.closeTime}</span>
                        </button>
                        <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
                              <svg className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        {/* カスタム時間ピッカー */}
                        {openTimePicker?.dayIndex === dayIndex && openTimePicker?.slotIndex === slotIndex && openTimePicker?.field === 'closeTime' && (
                          <div
                            ref={timePickerRef}
                            className="fixed sm:absolute top-auto sm:top-full left-0 sm:left-0 right-0 sm:right-auto bottom-0 sm:bottom-auto mt-0 sm:mt-1 w-full sm:w-80 max-w-sm sm:max-w-none mx-auto sm:mx-0 bg-white rounded-t-2xl sm:rounded-xl shadow-2xl border border-gray-200 z-50 overflow-hidden"
                          >
                            <div className="p-3 sm:p-4 bg-gradient-to-r from-blue-500 to-blue-600">
                              <h3 className="text-white font-semibold text-sm sm:text-base">終了時間を選択</h3>
                            </div>
                            <div className="p-3 sm:p-4 max-h-[60vh] sm:max-h-none overflow-y-auto">
                              <div className="flex gap-3 sm:gap-4 justify-center">
                                {/* 時選択 */}
                                <div className="flex-1 min-w-0">
                                  <label className="block text-xs font-medium text-gray-700 mb-2">時</label>
                                  <div className="border border-gray-200 rounded-lg overflow-hidden max-h-48 sm:max-h-64 overflow-y-auto">
                                    {hourOptions.map((hour) => {
                                      const currentTime = parseTime(slot.closeTime)
                                      const isSelected = hour === currentTime.hour
                                      return (
                                        <button
                                          key={hour}
                                          type="button"
                                          onClick={() => handleHourSelect(hour)}
                                          className={`w-full px-3 sm:px-4 py-2.5 sm:py-2 text-sm sm:text-base transition-colors touch-manipulation ${
                                            isSelected
                                              ? 'bg-blue-500 text-white font-semibold'
                                              : 'bg-white text-gray-700 hover:bg-blue-50 active:bg-blue-100'
                                          }`}
                                        >
                                          {hour}
                                        </button>
                                      )
                                    })}
                                  </div>
                                </div>
                                {/* 分選択 */}
                                <div className="flex-1 min-w-0">
                                  <label className="block text-xs font-medium text-gray-700 mb-2">分</label>
                                  <div className="border border-gray-200 rounded-lg overflow-hidden max-h-48 sm:max-h-64 overflow-y-auto">
                                    {minuteOptions.map((minute) => {
                                      const currentTime = parseTime(slot.closeTime)
                                      const isSelected = minute === currentTime.minute
                                      return (
                                        <button
                                          key={minute}
                                          type="button"
                                          onClick={() => handleMinuteSelect(minute)}
                                          className={`w-full px-3 sm:px-4 py-2.5 sm:py-2 text-sm sm:text-base transition-colors touch-manipulation ${
                                            isSelected
                                              ? 'bg-blue-500 text-white font-semibold'
                                              : 'bg-white text-gray-700 hover:bg-blue-50 active:bg-blue-100'
                                          }`}
                                        >
                                          {minute}
                                        </button>
                                      )
                                    })}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                      </div>
                      <div className="flex gap-2 sm:ml-2">
                        {hours.timeSlots.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeTimeSlot(dayIndex, slotIndex)}
                            className="flex-1 sm:flex-none px-2 py-1 text-sm text-red-600 hover:text-red-700 font-medium border border-red-600 rounded-md hover:bg-red-50 sm:border-0 sm:hover:bg-transparent"
                          >
                            削除
                          </button>
                        )}
                        {slotIndex === hours.timeSlots.length - 1 && hours.timeSlots.length < 2 && (
                          <button
                            type="button"
                            onClick={() => addTimeSlot(dayIndex)}
                            className="flex-1 sm:flex-none px-3 py-1 text-sm text-blue-600 hover:text-blue-700 font-medium border border-blue-600 rounded-md hover:bg-blue-50"
                          >
                            + 時間帯を追加
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              {hours.isClosed && (
                <div className="pl-16 text-sm text-gray-500 italic">
                  この日は終日閉店です
                </div>
              )}
            </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* タグ選択セクション */}
      <div className="space-y-6 border-t pt-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">タグ選択</h3>
        
        {Object.entries(TAG_OPTIONS).map(([key, { label, options }]) => {
          // レストランタイプは、categoryの下に表示するため、ここではスキップ
          if (key === 'restaurantType') {
            return null
          }
          
          return (
          <div key={key} className="space-y-3">
            <label className="block text-sm font-medium text-gray-700">
                {label} {key !== 'anniversary' && <span className="text-red-500">*</span>}
            </label>
            <div className="flex flex-wrap gap-2">
              {options.map((option) => {
                const isSelected = formData.tags[key as keyof typeof TAG_OPTIONS]?.includes(option) || false
                  // 価格帯は唯一選択のスタイル（ラジオボタン風）
                  const isSingleSelect = key === 'priceRange'
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => handleTagChange(key as keyof typeof TAG_OPTIONS, option)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                      isSelected
                        ? 'bg-blue-600 text-white hover:bg-blue-700'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {option}
                  </button>
                )
              })}
            </div>
              {/* レストランタイプは、形態の「レストラン」の下に表示 */}
              {key === 'category' && formData.tags.category.includes('レストラン') && (
                <div className="ml-4 space-y-3 pt-2 border-l-2 border-gray-200 pl-4">
                  <label className="block text-sm font-medium text-gray-700">
                    {TAG_OPTIONS.restaurantType.label} <span className="text-red-500">*</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {TAG_OPTIONS.restaurantType.options.map((option) => {
                      const isSelected = formData.tags.restaurantType.includes(option)
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => handleTagChange('restaurantType', option)}
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                            isSelected
                              ? 'bg-blue-600 text-white hover:bg-blue-700'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          {option}
                        </button>
                      )
                    })}
                  </div>
              </div>
            )}
          </div>
          )
        })}
      </div>

      {/* 送信ボタン */}
      <div className="pt-4 flex justify-center">
        <button
          type="submit"
          disabled={isSubmitting || !isFormValid()}
          className="w-full sm:w-[240px] bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 font-medium transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          {isSubmitting ? '保存中...' : '店舗を追加登録'}
        </button>
      </div>
    </form>
  )
}

export default StoreInfoForm

