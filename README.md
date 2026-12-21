# 我的车呢？ · 清华园连连看

[直接开始游戏](https://tsinghua-mobilecar.netlify.app/) · [新站恢复存档](https://tsinghua-mobilecar.netlify.app/transfer.html)

点击两辆同款车，用最多转两次弯的连线消除。清出从自己的车到出口的路线后，点「开出去上课」。四关均有普通、困难模式。连击可暂时抵御人潮。

v3.8.0 普通模式采用分层停车。先消前排，后排才会露出来。关卡和背包进度保留，风云榜的「查看旧榜」可回顾原普通模式的成绩。

v2.8 加入「清华园奇遇录」。在首页点奇遇录查看线索，收集三次奇遇、通过普通四关和至少一个困难关后，点月亮挑战凌晨的清华园。收藏保存在当前浏览器。

v3.4.2 已采用无鼓版《早安，清华园》和气泡消除、连击音效。可在声音设置中分档试听。

从宿舍开始，同一难度连过四关自动同步到风云榜。普通和困难分别统计总用时、总得分、最高连击和总消除对数。每关四种道具合计可用一次。未通关、单关练习、夜关不入榜。开局需联网，提交中断后可在开局 24 小时内重新打开风云榜补交。

## v3.5 独立部署

[Netlify 部署、数据导入及切换手册](docs/netlify.md) · [旧站存档搬家](https://tsinghua-scooter.xumingxing1999.chatgpt.site/transfer.html)

v3.5.2 已上线。GitHub main 自动部署，旧服务器历史数据已迁移。两个站点后续数据独立，浏览器存档需由玩家加密搬家。

## 本地启动

使用 Node.js 24，在仓库根目录执行 `node server.cjs`，访问 http://localhost:3000 。无需安装运行时依赖。服务默认监听所有网络接口，使用 PORT 指定端口，BOARD_DB 指定 SQLite 数据库路径。请将数据库保存在 game 目录以外。浏览器存储本机进度及身份密钥，请勿分享密钥。

## 代码与部署

- game 包含页面、图像、字体及规则。字体许可见 game/OFL.txt。
- server.cjs 提供 Node.js 版静态资源与同源 /api/rank 接口。GitHub Pages 单独托管静态文件无法运行联网榜单。
- hosting 包含公开站点使用的 Worker 和 D1 建表迁移。部署到支持 Worker 的环境时，将 D1 绑定命名为 DB，按序应用 hosting/drizzle 中未执行的迁移（旧库只追加 0001_receipt.sql）。构建时在本地 .openai/hosting.json 填写站点 project_id 和 d1 字段 DB，执行 `node hosting/build.mjs`。部署产物入口为 dist/server/index.js。GitHub 推送和站点发布分别进行。
- tests 目录中的 Node.js 规则测试可用 `node tests/race.cjs` 运行。浏览器测试需要 Python Playwright 和 Chromium。
- 设计档案见 [docs/game-design.md](docs/game-design.md)。排行榜采用浏览器匿名身份，线上和本地数据库独立。
