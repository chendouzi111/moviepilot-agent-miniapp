# 项目架构与连接架构（MP小程序直连版）

## 连接架构

```text
┌──────────────────┐  HTTPS（JSON + 用户 JWT）  ┌────────────────────────────────────────┐
│ MP小程序直连版    │ ─────────────────────────▶ │ MoviePilot v3                          │
│ login / chat     │ ◀───────────────────────── │ ├─ 原生 API（登录/媒体/订阅/下载/智能体） │
└──────────────────┘                            │ └─ 插件 API（AgentTrust / AgentTrustGateway）│
                                                └───────────────┬────────────────────────┘
                                                                ▼
                                                  PT 站点 / 下载器 / outbox / 微信 API
```

- 小程序不经过 Relay Gateway，没有端到端加密信封与 NAS 绑定；HTTPS 由你的反向代理或阿里云 ESA 提供。
- `utils/api.js`：
  - 请求自动附带 `Authorization: Bearer <token>`；
  - 把代码中统一的 `/api/v1/plugin/<插件ID>/...` 路径重写到主 `pluginId`（默认 `AgentTrust`）；
  - 若返回 404，自动尝试另一个直连插件 ID（`AgentTrustGateway` ↔ `AgentTrust`）。
- 智能体流式：直接 `wx.request({enableChunked:true})` 请求 `baseUrl + /api/v1/message/agent/stream`。

## 目录结构

```text
app.js / app.json / app.wxss / theme.json   全局配置与主题
pages/login/                               登录页（首屏）
pages/chat/                                聊天与功能卡片（含主题/账号菜单/订阅）
utils/config.js                            部署配置
utils/api.js                               请求封装 + 插件 ID 重写/回退
utils/auth.js                              token/user 本地存储
utils/theme.js                             全局主题工具
utils/utf8.js                              SSE UTF-8 增量解码
```

## 安全模型

- 登录密码只用于向 `baseUrl` 的 MoviePilot 换取 JWT；不保存密码（除非用户主动选择本机记住）。
- 本地 token 可被清除（退出/切换账号/401）；不经过第三方服务器。
- 仓库脱敏：`project.config.json` appid 为 `touristappid`，`utils/config.js` 为占位示例；不包含真实域名/模板 ID/密钥。
