# 接口说明（MP小程序直连版）

本小程序不提供自己的服务端，直接调用 MoviePilot 原生 API 与直连插件 API。

## 1. MoviePilot 原生 API（直连 `baseUrl`）

| 方法 | 路径 | 用途 |
| --- | --- | --- |
| POST | `/api/v1/login/access-token` | 账号密码登录（form-urlencoded） |
| GET/PUT | `/api/v1/user/current` | 当前用户/修改密码 |
| GET | `/api/v1/media/search?title=&page=&count=` | 媒体搜索 |
| GET | `/api/v1/media/{id}` | 媒体详情 |
| GET/POST/DELETE | `/api/v1/subscribe/` | 订阅列表/创建/删除 |
| GET | `/api/v1/download/`、`/api/v1/download/start|stop/{hash}` | 下载列表/暂停继续 |
| GET | `/api/v1/history/transfer` | 入库记录 |
| GET | `/api/v1/message/agent/sessions...` | 智能体会话列表/详情/停止/删除 |
| POST | `/api/v1/message/agent/stream` | 智能体 SSE 流式对话 |
| POST | `/api/v1/message/agent/callback` | 智能体选择回调 |
| GET | `/api/v1/plugin/`、`/api/v1/plugin/form/{id}`、`/api/v1/plugin/{id}` | 插件列表/配置 |
| GET/POST | `/api/v1/system/settings/catalog`、`/api/v1/system/setting/{key}` | MP 设置 |

## 2. 直连插件 API（自动选择）

路径统一写成 `/api/v1/plugin/AgentTrustRelay/...`（兼容公共版代码），`utils/api.js` 会自动重写到 `config.pluginId`（默认 `AgentTrust`），404 时尝试另一个直连 ID（`AgentTrustGateway`）。

实际插件接口（`AgentTrust` / `AgentTrustGateway` 相同，除网关版多 `/cert/renew`）：

| 方法 | 路径 | 权限 | 说明 |
| --- | --- | --- | --- |
| GET | `.../trusted` | API Key | 授信名单 |
| GET | `.../check` | 登录 | 当前用户身份/智能体权限/菜单权限 |
| GET | `.../notifications?limit=30` | 登录 | 通知聚合 |
| POST | `.../wx/bind` | 登录 | 绑定微信 openid |
| POST | `.../wx/quota` | 登录 | 上报订阅授权次数 |
| GET | `.../wx/status` | 登录 | 绑定/额度/推送就绪 |
| GET | `.../site/status` | 管理员 | 站点状态与用户数据 |
| POST | `.../site/signin/start`、GET `/result` | 管理员 | 站点签到任务/结果 |
| POST | `.../site/keep/start`、GET `/result` | 管理员 | 保号现场查询 |
| GET | `.../admin/plugins` | 管理员 | 已安装插件列表 |
| POST | `.../admin/plugin/toggle`、`/reload` | 管理员 | 启用/停用/重载插件 |
| GET | `.../admin/system` | 管理员 | 系统状态摘要 |
| POST | `.../net/check` | 管理员 | GitHub 网络检测 |

详细请求/响应定义见配套插件仓库 `docs/api.md`。

## 3. 本地存储键

| 键 | 内容 |
| --- | --- |
| `mp_token` | MoviePilot 登录 JWT |
| `mp_user` | 当前用户信息 |
| `mp_login_remember` | 可选的记住账号密码 |
| `mp_chat_mode_<user>` | 上次会话模式（basic/agent） |
| `mp_local_chat_<user>` | 基础模式本地聊天记录（不保存函数卡片） |
| `mp_theme_cfg` | 主题外观与主题色 |
