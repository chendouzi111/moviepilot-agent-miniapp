# 更新日志

## 2026-12-25 v3.0.0（MP小程序直连版）

- 直连版重新更新：以 MP小程序公共版最新界面/功能为基线，去掉 NAS 绑定、扫码配对、网关管理页面与端到端中转代码。
- 打开小程序直接进入 MoviePilot 登录页（首屏 login），登录后功能与公共版一致（聊天/搜索/订阅/下载/入库/通知/站点/插件/MP 设置/智能体/主题/微信订阅消息）。
- 支持「微信直连标准版 AgentTrust」与「微信直连网关版 AgentTrustGateway」：统一路径自动重写 + 404 回退。
- 仓库脱敏：`baseUrl` 占位示例，`subscribeTemplateId` 留空，`appid` 使用 `touristappid`。

## 2026-12-23 已停更

- 本项目（直连版小程序）已停止更新，请使用共享版：[moviepilot-relay-miniapp](https://github.com/chendouzi111/moviepilot-relay-miniapp)。
- 共享版配套插件与中转网关：[moviepilot-agenttrust-relay](https://github.com/chendouzi111/moviepilot-agenttrust-relay)。
- 新方案：普通用户无需公网 IP / 域名，NAS 插件出站 WSS 连接中转服务器，端到端加密访问家里的 MoviePilot。

## 2026-12-21

- 仅保留 `login` 与 `chat` 两个页面；管理能力全部收进输入栏左侧「功能」卡片的 5 个分组（功能 / 管理 / 站点 / 系统 / 智能体）。
- MoviePilot 账号登录 + 授信鉴权；普通用户走基础会话（片名搜索 → 卡片 → 订阅），授信用户可进入智能体会话。
- 智能体 SSE 流式输出；记住上次模式与最近会话，重开自动续接。
- 后台任务支持：会话 `is_processing` 轮询、`steering` 事件提示、停止任务（修复退出小程序后重进发送显示「（没有返回内容）」）。
- 低频推送额度自动补满：点击任意处自动补到 10 次（已勾选「总是保持以上选择」时并发补满）；首次引导勾选总是保持；拒绝后本次打开不再打扰。
- 订阅 / 下载管理、站点状态、站点签到、保号现场查询、网络检测、插件管理（启用 / 停用 / 重载）、系统状态卡片（管理员）。
- 双主题：白天 `#D1D1D6` 底色 + 白色半透明气泡 / 卡片，夜间 `#0D0E11`；12 色主题色板与 MP 一致。
- 移除全部 `panel-*` 页面与 `web-view`。
- 服务端地址与订阅消息模板 ID 收敛到 `utils/config.js`，仓库内无个人凭据。
