# Rudy’s — Favorite Records

极简主义个人专辑封面画廊。页面仅纯粹呈现专辑封面，点击即可跳转至对应的 Spotify 播放页面；所有专辑数据均存储在 **Cloudflare D1（SQLite）** 数据库中，并为多音乐平台、标签分类与策展笔记预留了完整的关系型表结构。

## 特性

- **纯粹封面墙**：1:1 方形画廊网格，零多余文字与装饰干扰。
- **双色系切换**：支持 **Paper（温润画廊纸白 `#F4F1EA`）** 与 **Vinyl（深夜黑胶炭黑 `#0D0D0C`）**，右上角一键切换并自动记忆偏好。
- **Cloudflare D1 数据库存储**：
  - `albums`：专辑基础信息、`year`、`note`（预留）与 `sort_order`（手动排序）。
  - `album_links`：多平台播放链接（`spotify`、`appleMusic`、`youtubeMusic` 等）。
  - `tags` / `album_tags`：预留多对多分类标签表，`/api/albums?tag=<slug>` 与 `/api/tags` 已就绪。

## 本地运行

```bash
npm install
npm run db:migrate:local
npm run db:sync:local
npm run dev
```

## 添加与同步专辑

```bash
# 1. 从 Spotify 链接抓取专辑信息写入 src/data/albums.json
npm run add-album -- "https://open.spotify.com/album/你的专辑ID"

# 2. 同步到云端 D1 数据库（以及本地开发库）
npm run db:sync
npm run db:sync:local
```

## 部署

```bash
npm run deploy
```

线上地址：https://albums.rudychan.workers.dev
