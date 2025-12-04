# メニュー画像のDB構造提案

## 概要
メニュー表の画像を他の画像（料理・雰囲気の画像、追加画像）とは別画面で表示するため、データベースで分けて管理することを推奨します。

## 推奨DB構造

### 方法1: 別カラムで管理（推奨）

`stores`テーブルに以下のカラムを追加します：

```sql
-- メニュー画像のURL配列
ALTER TABLE stores 
ADD COLUMN IF NOT EXISTS menu_image_urls TEXT[] DEFAULT '{}';

-- メニュー画像のメタデータ（カテゴリ情報含む）
ALTER TABLE stores 
ADD COLUMN IF NOT EXISTS menu_image_data JSONB DEFAULT '[]'::jsonb;
```

**メリット：**
- 通常の画像（`image_urls`, `image_data`）とメニュー画像（`menu_image_urls`, `menu_image_data`）が明確に分離される
- 別画面での表示時に、単純に`menu_image_urls`を取得すればよい
- クエリがシンプルでパフォーマンスが良い

**データ構造：**
- `menu_image_urls`: `TEXT[]` - メニュー画像のURL配列
- `menu_image_data`: `JSONB` - 以下の形式の配列
  ```json
  [
    {
      "url": "https://...",
      "category": "menuFood" // または "menuDrink"
    }
  ]
  ```

### 方法2: image_dataでカテゴリで区別

既存の`image_data`に全ての画像（通常画像+メニュー画像）を含め、`category`で区別する方法。

**メリット：**
- 既存の構造を活用できる
- 統一的な管理が可能

**デメリット：**
- 別画面で表示する際に、`category`でフィルタリングが必要
- 画像が多い場合、不要なデータも取得することになる

## 推奨：方法1

メニュー画像を別画面で表示する要件を考慮すると、**方法1（別カラムで管理）**を強く推奨します。

実装済みのコードは方法1を前提としています。

## マイグレーション例

既存データがある場合のマイグレーション：

```sql
-- 1. カラムを追加
ALTER TABLE stores 
ADD COLUMN IF NOT EXISTS menu_image_urls TEXT[] DEFAULT '{}';

ALTER TABLE stores 
ADD COLUMN IF NOT EXISTS menu_image_data JSONB DEFAULT '[]'::jsonb;

-- 2. 既存データがある場合、必要に応じてデータ移行
-- （既存データにメニュー画像が含まれている場合のみ）
-- UPDATE stores SET menu_image_urls = ARRAY[]::TEXT[] WHERE menu_image_urls IS NULL;
-- UPDATE stores SET menu_image_data = '[]'::jsonb WHERE menu_image_data IS NULL;
```

## 使用例

### 通常の画像を取得
```sql
SELECT image_urls, image_data FROM stores WHERE id = 'xxx';
```

### メニュー画像のみ取得
```sql
SELECT menu_image_urls, menu_image_data FROM stores WHERE id = 'xxx';
```

### 全ての画像を取得（両方を結合）
```sql
SELECT 
  image_urls AS regular_images,
  image_data AS regular_image_data,
  menu_image_urls AS menu_images,
  menu_image_data AS menu_image_data
FROM stores 
WHERE id = 'xxx';
```

