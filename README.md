# 店舗情報入力アプリ

店舗側が情報を入力するためのWebアプリケーションです。

## 機能

- **Google認証によるログイン/アカウント作成**
- 店舗名の入力（必須）
- 店舗画像のアップロード（1~10枚、正方形の画像のみ、1枚目がサムネイル）
- Google Mapリンクの入力（必須）
- 営業時間の入力（月〜日、各曜日必須）
  - 終日閉店の設定が可能
  - 1日あたり最大2つの営業時間帯を設定可能（例：11:00-14:00、17:00-22:00）
  - デフォルト値：9:00-21:00
- Supabaseへのデータ保存

## セットアップ

### 必要な環境

- Node.js 18以上
- npm または yarn
- Supabaseアカウントとプロジェクト

### インストール

```bash
npm install
```

### 環境変数の設定

`.env.local`ファイルをプロジェクトのルートディレクトリに作成し、以下の環境変数を設定してください：

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

**重要事項：**
- Next.js では環境変数名が `NEXT_PUBLIC_` で始まる必要があります（クライアント側で使用するため）
- `.env.local` ファイルは `.gitignore` に含まれているため、Git にはコミットされません
- 実際の値は Supabase ダッシュボードの **Settings > API** から取得できます
- 環境変数が設定されていない場合、アプリケーション起動時にエラーが表示されます

**ファイルの位置付け：**
- `.env.local`: ローカル開発環境用（Git にコミットしない）
- `.env`: 共有可能な環境変数（必要に応じて使用、通常は `.gitignore` に含める）
- `.env.production`: 本番環境用（デプロイ時に使用）

### Supabaseの設定

#### 1. Storageバケットの作成

Supabaseダッシュボードで以下のStorageバケットを作成してください：

- バケット名: `store-images`
- 公開バケット: 有効

**Storage RLSポリシーの設定:**

以下のSQLを実行して、認証済みユーザーが画像をアップロード・読み取りできるようにします：

```sql
-- 認証済みユーザーが画像をアップロードできるようにする
CREATE POLICY "Authenticated users can upload images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'store-images');

-- 認証済みユーザーが画像を更新できるようにする
CREATE POLICY "Authenticated users can update images"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'store-images')
WITH CHECK (bucket_id = 'store-images');

-- 認証済みユーザーが画像を削除できるようにする
CREATE POLICY "Authenticated users can delete images"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'store-images');

-- 誰でも画像を読み取れるようにする（公開バケットのため）
CREATE POLICY "Public can read images"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'store-images');
```

#### 2. データベーステーブルの作成

以下のSQLを実行してテーブルを作成してください：

**profiles テーブル:**
```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  role TEXT DEFAULT 'user',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS ポリシー
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);
```

**stores テーブル:**
```sql
CREATE TABLE stores (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  store_name TEXT NOT NULL,
  thumbnail_image_url TEXT NOT NULL,
  image_urls TEXT[] NOT NULL,
  google_map_link TEXT NOT NULL,
  business_hours JSONB NOT NULL,
  tags JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS ポリシー
ALTER TABLE stores ENABLE ROW LEVEL SECURITY;

-- 認証済みユーザーが店舗情報を閲覧できるようにする
CREATE POLICY "Authenticated users can view stores"
  ON stores FOR SELECT
  TO authenticated
  USING (true);

-- 認証済みユーザーが店舗情報を追加できるようにする
CREATE POLICY "Authenticated users can insert stores"
  ON stores FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- 認証済みユーザーが店舗情報を更新できるようにする（将来的に所有者のみに制限可能）
CREATE POLICY "Authenticated users can update stores"
  ON stores FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- 認証済みユーザーが店舗情報を削除できるようにする（将来的に所有者のみに制限可能）
CREATE POLICY "Authenticated users can delete stores"
  ON stores FOR DELETE
  TO authenticated
  USING (true);
```

**store_owners テーブル（将来的な拡張用）:**
```sql
CREATE TABLE store_owners (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  store_id UUID REFERENCES stores(id) ON DELETE CASCADE,
  role TEXT CHECK (role IN ('owner', 'staff')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS ポリシー
ALTER TABLE store_owners ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own store ownership"
  ON store_owners FOR SELECT
  USING (auth.uid() = user_id);
```

#### 3. Google OAuth プロバイダーの設定

Supabase ダッシュボードで Google OAuth プロバイダーを有効化し、必要な認証情報を設定してください。

### 開発サーバーの起動

```bash
npm run dev
```

ブラウザで `http://localhost:3000` を開いてください。

**認証フロー:**
1. `/login` にアクセスして Google アカウントでログイン
2. 認証後、`/dashboard` にリダイレクト
3. `/store/new` で店舗情報を登録

### ビルド

```bash
npm run build
```

## 技術スタック

- Next.js 14 (App Router)
- React 18
- TypeScript
- Tailwind CSS
- Supabase (Database, Storage, Auth)
- @supabase/ssr (サーバーサイドレンダリング対応)

## データベーススキーマ

### stores テーブル

| カラム名 | 型 | 説明 |
|---------|-----|------|
| id | UUID | 主キー |
| store_name | TEXT | 店舗名 |
| thumbnail_image_url | TEXT | サムネイル画像URL（1枚目の画像） |
| image_urls | TEXT[] | 画像URLの配列 |
| google_map_link | TEXT | Google Mapのリンク |
| business_hours | JSONB | 営業時間（曜日ごとの情報、詳細は下記参照） |
| tags | JSONB | タグ情報（カテゴリ、価格帯、利用シーンなど） |
| created_at | TIMESTAMP | 作成日時 |

### business_hours の JSONB 構造

`business_hours`カラムは以下の構造のJSONB配列として保存されます：

```json
[
  {
    "day": "月",
    "isClosed": false,
    "timeSlots": [
      {
        "openTime": "09:00",
        "closeTime": "21:00"
      }
    ]
  },
  {
    "day": "火",
    "isClosed": true,
    "timeSlots": []
  },
  {
    "day": "水",
    "isClosed": false,
    "timeSlots": [
      {
        "openTime": "11:00",
        "closeTime": "14:00"
      },
      {
        "openTime": "17:00",
        "closeTime": "22:00"
      }
    ]
  }
  // ... 他の曜日
]
```

**フィールド説明：**
- `day`: 曜日（"月"、"火"、"水"、"木"、"金"、"土"、"日"）
- `isClosed`: 終日閉店フラグ（`true`の場合は終日閉店）
- `timeSlots`: 営業時間帯の配列（最大2つまで）
  - `openTime`: 開始時間（HH:mm形式）
  - `closeTime`: 終了時間（HH:mm形式）

### Supabase側の調整事項

**既存のテーブルがある場合：**

現在の`business_hours`カラムがJSONB型であれば、**追加のマイグレーションは不要**です。JSONB型は柔軟な構造をサポートしているため、新しい構造（`isClosed`、`timeSlots`配列）をそのまま保存できます。

ただし、既存のデータが古い形式（`openTime`、`closeTime`を直接持つ形式）の場合は、以下のいずれかの対応が必要です：

1. **既存データを新しい形式に移行する**（推奨）
   ```sql
   -- 既存データを新しい形式に変換する例
   UPDATE stores
   SET business_hours = (
     SELECT jsonb_agg(
       jsonb_build_object(
         'day', day,
         'isClosed', false,
         'timeSlots', jsonb_build_array(
           jsonb_build_object(
             'openTime', COALESCE(open_time, '09:00'),
             'closeTime', COALESCE(close_time, '21:00')
           )
         )
       )
     )
     FROM jsonb_array_elements(business_hours) AS elem
   )
   WHERE business_hours IS NOT NULL;
   ```

2. **既存データをクリアして新規データのみ使用する**
   ```sql
   -- 既存の営業時間データをクリア（注意：既存データが失われます）
   UPDATE stores SET business_hours = '[]'::jsonb;
   ```

**新規テーブル作成の場合：**

以下のSQLでテーブルを作成してください（`tags`カラムも含む）：

```sql
CREATE TABLE stores (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  store_name TEXT NOT NULL,
  thumbnail_image_url TEXT NOT NULL,
  image_urls TEXT[] NOT NULL,
  google_map_link TEXT NOT NULL,
  business_hours JSONB NOT NULL,
  tags JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## 注意事項

- 画像は正方形のみアップロード可能です
- 画像は最大10枚までアップロードできます
- 全ての項目が入力必須です
