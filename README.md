# 今日清单 · 待办与习惯打卡

手机优先的待办清单 + 习惯打卡 Web App（Tiana Web 站内托管）。

## 交付记录
- Web 应用名称：今日清单
- Web ID：`xzo47jzuy5jv`
- 入口：`assets/app.js`（esbuild 打包 `src/app.js`）
- 数据库：SQLite 实例 `sqlite-4EfOca5JQjOdzrbpiWCT043M`（已绑定）
- 当前发布：`19a0aa9bfb910372b5232a4e79938df3`，归档 SHA256 `d3da9b465cf1efe5904aeac6f6e2213195efae0e81fbc4c7d7f28198eb0741fe`
- 浏览器入口：https://xzo47jzuy5jv.tianacloud.site/web/xzo47jzuy5jv/
- 管理入口：https://console.tianacloud.com/console/web/xzo47jzuy5jv
- 小程序入口：https://console.tianacloud.com/mini-program/apps/xzo47jzuy5jv

## 数据存储
- 首选：浏览器直连 SQLite（hrana-v3，`window.tiana.auth` 动态鉴权），三张表 `tasks` / `habits` / `habit_logs` 在应用启动时以 `CREATE TABLE IF NOT EXISTS` 幂等建立（见 `schema.sql`）。
- 兜底：运行环境拿不到账号通道时自动切本地存储（localStorage），界面在「数据」页显示当前实际模式。

## 构建
```sh
npx esbuild src/app.js --bundle --format=esm --target=es2020 --outfile=assets/app.js --minify
mkdir -p dist/assets && cp index.html dist/index.html && cp assets/app.js dist/assets/app.js && cp icon.png dist/icon.png
tiana web publish xzo47jzuy5jv --dir dist
```

## 已知限制
- 表结构由前端启动时建立；CLI 连该 SQLite 实例报 `CONNECT_TLS`（同环境 curl/node TLS 正常），故未用 CLI 执行 schema.sql。
- 数据未按账号隔离（无 user_id 列），同一链接多人使用会共享数据。
