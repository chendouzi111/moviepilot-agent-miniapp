# 接口说明（小程序侧）

> 完整的插件接口与响应字段见插件仓库 [docs/api.md](https://github.com/chendouzi111/moviepilot-agenttrust/blob/main/docs/api.md)。

插件路由统一前缀：`/api/v1/plugin/AgentTrust`。
返回信封与 MoviePilot 插件规范一致：`{"success": true, "message": "", "data": {...}}`。

鉴权方式：

- `apikey`：请求头 `X-API-KEY: <MoviePilot API_TOKEN>`
- `bear`：请求头 `Authorization: Bearer <MoviePilot 登录 JWT>`（用户登录后由小程序 `utils/api.js` 自动附带）

## 1. AgentTrust 插件接口

| 方法 | 路径 | 鉴权 | 说明 |
| --- | --- | --- | --- |
| GET | `/trusted` | apikey | 查询授信用户名单，返回 `data.trusted` |
| GET | `/check` | bear | 校验当前登录用户是否可使用智能体；返回 `data: {username, super_user, trusted, allowed, enabled}` |
| GET | `/notifications?limit=30` | bear | 当前用户通知列表（订阅成功 / 下载开始 / 入库完成），带海报 `poster`、标题、时间等 |
| POST | `/wx/bind` | bear | 用 `wx.login()` 的 `code` 换取 openid 并绑定；body `{"code":"..."}` |
| POST | `/wx/quota` | bear | 上报一次订阅授权额度；body `{"count":1}`，每人上限 50；返回 `data.quota` |
| GET | `/wx/status` | bear | 查询绑定状态与剩余额度；返回 `data: {bound, quota, openid_tail, push_ready, ...}` |
| GET | `/site/status` | bear（仅管理员） | 站点状态与用户数据；返回 `data.sites`（站点、等级、分享率、做种、上传/下载、魔力、更新时间等） |
| POST | `/site/signin/start` | bear（仅管理员） | 开始站点签到（后台线程调用 PTSiteSignIn）；返回 `data: {started, running}` |
| GET | `/site/signin/result` | bear（仅管理员） | 查询签到运行状态与最近结果 `data: {running, items}` |
| POST | `/site/refresh/start` | bear（仅管理员） | 开始站点刷新（连接测试 + 用户数据）；返回 `data: {started, running}` |
| GET | `/site/refresh/result` | bear（仅管理员） | 查询站点刷新结果 |
| POST | `/site/keep/start` | bear（仅管理员） | 开始保号现场查询：刷新站点用户数据并按 PTDepilerMp 规则计算缺口 |
| GET | `/site/keep/result` | bear（仅管理员） | 查询保号现场查询结果：`data.items[]` 含 `site`、`current_level`、`retained`、`current{ratio,seeding,upload,download,bonus}`、`details[{key,label,need,have,status,gap}]` |
| GET | `/admin/plugins?page=1&count=10` | bear（仅管理员） | 已安装插件列表；`items: id/name/version/author/desc/enabled/is_local/has_update`，另有 `total`、`enabled_count`、`instance_loaded` |
| POST | `/admin/plugin/toggle?id=<id>&enabled=0\|1` | bear（仅管理员） | 启用 / 停用插件（修改插件配置 `enabled` 位并回读校验，不卸载实例；禁止停用 AgentTrust 自身） |
| POST | `/admin/plugin/reload?id=<id>` | bear（仅管理员） | 重载插件 |
| GET | `/admin/system` | bear（仅管理员） | 系统状态摘要（版本、运行时长、CPU、内存、存储、本月入库、插件运行时） |
| POST | `/net/check` | bear（仅管理员） | 检测访问 GitHub 主站 / API / Raw / Codeload 的网络状态（含代理） |

### 1.1 后台任务轮询约定

站点签到 / 站点刷新 / 保号查询 / 网络检测均为「start + result」模式：

1. `POST .../start` 立即返回 `running: true`（已有任务则在跑时返回 `started: false`）。
2. 小程序每 1.5 秒调用 `GET .../result`，最多 40 次；`running: false` 时展示 `items`。

### 1.2 微信推送逻辑

- 绑定与额度：`/wx/bind` 保存 `username → openid`；`/wx/quota` 累加额度（上限 50）；`/wx/status` 返回 `push_ready`（AppID、AppSecret、模板 ID 是否齐全）。
- 后台服务 `wx_push_pending` 扫描 MoviePilot outbox 的订阅成功 / 下载开始 / 入库完成事件，按订阅的片名匹配用户，调用微信 `subscribeMessage.send` 推送；成功后扣减对应额度并记账。
- 模板字段：`thing1` 片名、`thing2` 演员、`character_string4` 评分、`time6` 时间、`thing5` 备注。

## 2. 小程序使用的 MoviePilot 核心接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/v1/login/access-token` | 表单 `username` / `password` 登录，返回 `access_token` 与用户信息 |
| GET | `/api/v1/message/agent/sessions?page=1&count=30` | 当前用户的历史智能体会话列表 |
| GET | `/api/v1/message/agent/sessions/{session_id}` | 会话详情：`messages[]`、`is_processing`、`title` 等 |
| POST | `/api/v1/message/agent/sessions/{session_id}/stop` | 停止当前正在执行的任务 |
| POST | `/api/v1/message/agent/stream` | 智能体 SSE 流式对话（body 含 `text`、`session_id` 等） |
| POST | `/api/v1/message/agent/callback` | 智能体消息里的交互按钮回调 |
| GET | `/api/v1/subscribe/?page=&count=` | 订阅列表 |
| POST | `/api/v1/subscribe/` | 新建订阅 |
| DELETE | `/api/v1/subscribe/{id}` | 删除订阅 |
| GET | `/api/v1/download/?page=&count=` | 下载任务 |
| DELETE | `/api/v1/download/{id}` | 删除下载任务（暂停 / 继续由下载管理卡片调用对应操作） |
| GET | `/api/v1/history/transfer?page=&count=` | 入库记录 |
| GET | `/api/v1/media/search?title=&page=&count=` | 片名搜索（卡片） |
| GET | `/api/v1/media/{media_id}?media_source=&type=` | 媒体详情（季集 / 评分 / 简介 / 演员） |

### 2.1 SSE 协议（`/api/v1/message/agent/stream`）

响应 `Content-Type: text/event-stream`，每个事件形如 `event: <type>\ndata: <json>\n\n`（不同 MP 版本可能用 `data` 内 `type` 字段）。小程序处理的事件：

| 事件 | 处理方式 |
| --- | --- |
| `start` | 记录 `session_id`，开始流式 assistant 气泡 |
| `delta` / 文本增量 | 拼接内容并 `collapseNewlines` 延迟到结束时整理，避免逐字正则开销 |
| `steering` | 上一轮任务仍在执行时的新消息并入：写入「已作为补充消息并入正在执行的上一轮任务…」，结束当前气泡并开启会话轮询 |
| `done` | 结束：整理内容，空内容兜底为「（没有返回内容）」，`sending: false` |
| `error` | 展示错误文案并结束 |

> 如果会话详情 `is_processing: true`：小程序每 3 秒轮询 `/sessions/{sid}`，任务完成后整体重渲染 `messages`（保留页面顶部 ⏳ 提示与「停止任务」按钮）。

## 3. 权限对照

- 所有 `/site/*`、`/admin/*`、`/net/check` 接口在插件内部再次检查 MoviePilot `super_user`，普通 Bearer 用户返回「暂不可用」或 403。
- 授信用户由 `/check` 判定：管理员 `allowed=true`；普通用户只有在插件「授信用户」名单且插件已启用时 `allowed=true`。
- 普通用户（未授信）不能用 `/api/v1/search/title`、`/api/v1/dashboard/*`，小程序基础搜索改用 `/api/v1/media/search` 与列表统计接口。
