Source: BUILD-BRIEF.md v4, 2026-11-28.

# 設計系統（v4）

文案一律來自 `CONTENT.md`；建置規則來自 `BUILD-BRIEF.md`。兩者衝突時以它們為準。舊版設計文件在 `archive/2026-11-pre-v4/`。

Tokens 實作在 `src/styles/tokens.css`。

## 字體

| 用途 | 字體 | 字重 | 備註 |
| --- | --- | --- | --- |
| 標題（h1–h3、品牌字、引言） | Newsreader | 300、斜體 300 | 開啟光學尺寸（`opsz` 6..72）。強調用斜體，不用粗體 |
| 內文、介面、按鈕、表單 | Geist | 400、500 | |
| 標籤、數字、小標、資訊列 | Geist Mono | 400 | 全大寫，字距 0.12–0.16em |
| 手寫筆記（只用在 02 段） | Caveat | 500 | 中文備援：LXGW WenKai TC |
| 中文標題／內文備援 | Noto Serif TC 300 / Noto Sans TC 400 | | 接在上面字體堆疊的後面 |

字體檔是自己託管的 Google Fonts 檔（只含拉丁字集和上表字重），放在 `public/fonts/`，由 `src/styles/fonts.css` 載入。中文字體只在 `/zh/cohort` 從 Google Fonts 載入。

```css
--font-display: "Newsreader", "Noto Serif TC", Georgia, serif;
--font-body: "Geist", "Noto Sans TC", system-ui, sans-serif;
--font-mono: "Geist Mono", ui-monospace, monospace;
--font-hand: "Caveat", "LXGW WenKai TC", cursive;
```

## 字級

| Token | 桌機 | 手機 | 行高 | 字距 |
| --- | --- | --- | --- | --- |
| display-xl（hero h1） | 88px | 44px | 1.02 | -0.015em |
| display-l（段落 h2） | 60px | 36px | 1.06 | -0.01em |
| display-m（卡片標題、h3） | 32px | 26px | 1.12 | 0 |
| body-l（導言） | 20px | 18px | 1.55 | 0 |
| body | 17px | 16px | 1.6 | 0 |
| small | 14px | 14px | 1.5 | 0 |
| label（mono） | 12px | 11px | 1.4 | 0.14em |

兩個尺寸之間用 `clamp()`。內文最寬 640px。藍色 hero 上小於 24px 的 Newsreader 若太細，那幾個小標題改用 400。中文頁標題行高 1.3。

## 色彩

| Token | 色碼 | 用途 |
| --- | --- | --- |
| ink | `#191919` | 文字、主要按鈕 |
| paper | `#FFFFFF` | 預設段落底色 |
| mist | `#F6F6F6` | 交替段落、卡片底 |
| sky | `#BFE0F4` | 柔和強調底、標籤 |
| blueprint | `#2640BE` | 連結、藍圖場景、焦點框 |
| butter | `#F5C94E` | 品牌字裡的 `/`；每頁最多一處強調 |
| line | `#E5E5E5` | 邊框、分隔線 |

插畫負責顏色，介面保持安靜：大多是 paper、ink、mist。所有文字符合 WCAG AA（4.5:1；24px 以上 3:1）。

`[TBD …]` 標籤：`#C0341E` 字（brief 原為 `#D93B23`，對比只有 3.99:1，2026-11-28 經 Ting 同意調深到 4.9:1）、`#FDECEA` 底、Geist Mono 11px。

## 形狀與間距

- 間距：4、8、12、16、24、32、48、64、96、128。
- 段落上下留白：桌機 128px，手機 72px。
- 卡片：圓角 16px，1px `line` 邊框或 `mist` 底，不用重陰影。
- 按鈕：膠囊形（圓角 999px），最小高度 48px。主要按鈕是 ink 底、paper 字；次要按鈕是文字連結加箭頭。

## 動態

- 函式庫：GSAP + ScrollTrigger。不用平滑捲動（Lenis），避免和手機原生捲動打架。
- Easing：`cubic-bezier(.22,1,.36,1)`。介面 300ms；場景跟著捲動。
- `prefers-reduced-motion`：每個場景都變成靜態圖加單純淡入，不釘住畫面。
- 手機（<768px）：不釘住超過 1.5 個螢幕的場景，優先用可橫滑的卡片列。
- 不用 WebGL、three.js 或 3D 模型。所有場景都是 2D 插畫圖層，用 CSS transform 移動。

## 插畫

- 檔案放在 `public/illustrations/`，路徑與尺寸統一由根目錄的 `illustrations.json` 設定。
- 還沒交付的插畫用佔位框：等比例的 mist 方框、1px 虛線 line 邊框、Geist Mono 寫檔名和一句說明。
- 真檔放進資料夾後會自動換上（見 `vite.config.js` 的 illustrations 外掛）。
