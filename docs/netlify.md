# v3.5 · 从 GitHub 发布到 Netlify

## 当前正式站

[游戏](https://darling-alpaca-f91466.netlify.app/) · [导入本机存档](https://darling-alpaca-f91466.netlify.app/transfer.html)。生产库已完成一次迁移，无需再导入。后续两个站点不互相同步。以下步骤供独立部署参考。

## 首次部署

1. 登录 [Netlify](https://app.netlify.com/)，选择 **Add new project → Import an existing project → GitHub**。授权仓库 `EucalyptusXu/tsinghua-scooter`，选择 `main`。
2. 保留仓库根目录作为 Base directory。Build command 留空，发布目录为 `game`，Functions 目录为 `netlify/functions`。根目录的 `netlify.toml` 已包含设置。不要只拖拽上传 game，也不要运行旧站的 Worker 构建命令。点击 Deploy。确认部署包含函数 rank。
3. 创建数据库，以下两种方式任选一种。数据库就绪前游戏可以打开，榜单会暂时不可用。先完成配置和迁移，再公开分享链接。
   - **Netlify Database**。仓库已包含 @netlify/database 和 netlify/database/migrations，部署自动建库。如未自动创建，进入项目 **Data & Storage → Database → Create a database manually**。仅支持按积分计费的套餐，计算和带宽会消耗额度。部署时读取平台注入的 `NETLIFY_DB_URL`。[官方入门](https://docs.netlify.com/build/data-and-storage/netlify-database/getting-started/)
   - **外部 PostgreSQL**。例如使用 Neon 为游戏创建专用数据库，在项目 **Project configuration → Environment variables** 设置 `DATABASE_URL`，值用供应商提供的带 TLS 的连接池 URL，作用域须包含 Functions，生产连接只用于 Production。预览使用独立测试库。本版优先使用 NETLIFY_DB_URL。只用外部数据库时须先移除平台自动建库配置并调整连接选择。不要把连接串放进代码、前端、截图或聊天。
4. 数据库角色需能在专用库创建 schema、表、索引和序列，并有读写权限。到 **Deploys → Trigger deploy** 重新部署。首次请求会自动初始化 `scooter` 下的 players、runs、tickets。后续推送 main 会触发 Git 自动部署。数据库结构不会由旧站自动复制。
5. 打开新网址，在清华园风云榜切换两种难度和四个指标。浏览器网络面板应显示 `POST /api/rank` 返回 200 和 JSON。没有历史成绩时空榜正常。404 时检查函数和根目录，503 检查环境变量范围、函数日志和数据库权限。请勿公开带玩家密钥的请求体。

## 切换前由站长迁移历史榜

- 首次导入宜在任何老玩家到新站恢复身份前进行。两个站点独立写入，不会自动合并。安排切换窗口，提醒玩家先在旧站完成挑战并打开榜单补交，暂停新开局。旧站保持可用，切换后仍在旧站产生的数据不会自动进入新库。
- 使用站点所有者权限从原站 D1 的 DB 绑定读取 players、runs、tickets 全部分页，按原字段类型分别放在 JSON 对象的三个同名数组内，保留 null 和凭证摘要。可请持有原站 Sites 权限的助手在切换时重新取快照。只导入原站真实快照，不要用开发库替代。备份必须放在私有目录，绝对不要提交到 GitHub 或发布目录。
- 在有 Node 22.13+ 的可信环境，从仓库根目录执行以下命令。将目标生产 PostgreSQL 连接串通过私有环境变量 DATABASE_URL 注入此终端。Netlify 函数的变量不会自动传到本地终端。若供应商提供直连地址，迁移时可用直连。

```sh
npm ci
npm run migrate -- /private/source.rank-backup.json
```

- 也支持带 receipt 字段的同结构 SQLite 文件。导入器保留旧编号和回执，跳过过期或已结算票据。完全相同的行重跑无新增。遇到内容或身份冲突整批回滚，先核对来源和目标，不要清库。历史 ID 预留 1 至 999999，新编号从 1000000 起。原站测试身份 2 继续排除。旧单关成绩只做留档。
- 对比两库玩家、各类成绩数量和榜单。用下方只读 SQL 检查。确认后再发布新网址，保留旧库供回退。临时快照按需安全保存。

```sql
SELECT count(*) FROM scooter.players;
SELECT level, count(*) FROM scooter.runs GROUP BY level ORDER BY level;
SELECT count(*) FROM scooter.tickets;
```

## 玩家迁移本机存档

在原浏览器打开[旧站存档搬家](https://tsinghua-scooter.xumingxing1999.chatgpt.site/transfer.html)，输入至少 10 个字符的独立密码，下载 .scooter 文件。在新站首次游戏前打开 `https://你的域名/transfer.html`，输入相同密码并恢复。使用最终域名，之后改域名需再次搬家。恢复会覆盖新站已有的本机记录，请先备份。文件含身份凭证，不可分享，忘记密码无法解密。原浏览器数据不删除。没有账号登录或后台自动同步背包。

## 维护验证

仅限隔离空库。先 npm ci，设置 TEST_POSTGRES=1 和专用测试 DATABASE_URL。分别对不同空库运行 `node tests/pg.mjs`、`python tests/ranking.py`、`python tests/receipts.py`。用 `python tests/transfer.py` 验证双站搬家。浏览器测试需要 Playwright 和 Chromium。正式站只查榜，不提交测试成绩。
