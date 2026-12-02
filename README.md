# Rudy’s — Favorite Records

极简主义个人专辑封面画廊。页面仅纯粹呈现专辑封面，点击即可跳转至对应的 Spotify 播放页面，同时在数据结构与样式系统中保留了双主题切换、多音乐平台以及未来分类标签的扩展能力。

## 特性

- **纯粹封面墙**：1:1 方形画廊网格，零多余文字与装饰干扰。
- **双色系切换**：支持 **Paper（温润画廊纸白 `#F4F1EA`）** 与 **Vinyl（深夜黑胶炭黑 `#0D0D0C`）**，右上角一键切换并自动记忆偏好。
- **可扩展架构**：
  - 专辑链接使用 `links: { spotify, appleMusic, youtubeMusic, ... }` 结构，主平台可在 `src/config/site.ts` 中配置。
  - 数据结构预留 `year`、`tags`、`note`、`addedAt` 字段，未来增加筛选或策展笔记时无需重构。

## 本地运行

```bash
npm install
npm run dev
```

## 快速添加你的专辑（辅助脚本）

项目内置了免 API Key 的脚本 `scripts/add-album.mjs`，可直接从 Spotify 链接抓取专辑名与高清封面并写入 `src/data/albums.json`：

```bash
# 1. 清除预设的 8 张占位示例封面（首次使用时建议执行）
npm run add-album -- --clear-samples

# 2. 粘贴 Spotify 专辑链接添加专辑
npm run add-album -- "https://open.spotify.com/album/xxxxxxxx"

# 可选：将封面图下载到本地 public/covers/（不依赖外部 CDN）
npm run add-album -- "https://open.spotify.com/album/xxxxxxxx" --local

# 可选：手动指定艺人名或插入到最前面
npm run add-album -- "https://open.spotify.com/album/xxxxxxxx" --artist "Miles Davis" --prepend
```

也可以不带参数直接运行 `npm run add-album` 进入交互模式。

## 最简单便宜的部署方式（¥0 免费方案）

本项目构建产物为纯粹的静态文件（`dist/`），无需服务器与数据库，推荐以下三种完全免费的部署方案：

1. **Cloudflare Pages（最推荐，全球访问快且不限流量）**
   - 将代码推送到 GitHub 仓库。
   - 登录 Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → 连接你的 GitHub 仓库。
   - 构建命令填 `npm run build`，输出目录填 `dist`。
   - 以后每次更新专辑并 push，网站自动更新，免费赠送 `xxx.pages.dev` 域名与 HTTPS。

2. **Vercel（同样零成本、操作最傻瓜）**
   - 登录 Vercel → **Add New Project** → 导入 GitHub 仓库 → 直接点击 **Deploy**（会自动识别 Vite 配置），完成后获得 `xxx.vercel.app`。

3. **GitHub Pages（无需额外注册第三方账号）**
   - 仓库已内置 `.github/workflows/deploy.yml`。
   - 推送至 GitHub 后，进入仓库 **Settings → Pages → Source** 选择 **GitHub Actions**，即可自动发布到 `https://<你的用户名>.github.io/<仓库名>/`。
