# MP小程序直连版

<p align="center">微信小程序 × MoviePilot v3 直连：打开直接登录 MoviePilot，不需要绑定 NAS、不需要中转 Gateway；核心功能与「MP小程序公共版」一致（仅去掉绑定 NAS / 网关相关页面与中转加密层）。</p>

## 定位

- **核心**：小程序通过 HTTPS 直接连接你的 MoviePilot，使用 MoviePilot 账号登录；后续聊天、媒体搜索/订阅、下载/入库、通知、站点/插件/系统管理、智能体对话等核心功能与公共版一致。
- **打开即登录**：`app.json` 首屏为 `pages/login/login`，没有 NAS 绑定页 / 网关管理页 / 扫码配对流程。
- **插件依赖**：MoviePilot 安装「微信直连标准版（AgentTrust）」或「微信直连网关版（AgentTrustGateway）」；小程序优先调用配置的 `pluginId`，404 时自动回退到另一个直连插件 ID。
- **需要公网入口**：MoviePilot 必须能被手机通过 HTTPS 访问（自己的反向代理/公网服务器，或使用「微信直连网关版」的阿里云 ESA 自动配置/证书）。

## 功能特性

- MoviePilot 账号登录（含本机记住账号密码、修改密码、切换账号、退出账号）。
- 智能体对话（SSE 流式输出、会话续接、停止任务、选择卡片；管理员/授信用户可用）。
- 传统模式：片名搜索 → 订阅卡片 → 订阅。
- 功能面板按身份显示（共 5 个分组）：
  - 功能（所有用户）：我的订阅、我的下载、入库记录；
  - 管理（授信用户/管理员）：订阅管理、下载管理；
  - 站点（管理员）：站点状态、站点签到、保号查询、网络状态；
  - 系统（管理员）：MP 设置、插件管理、系统状态；
  - 智能体（授信用户/管理员）：继续智能体对话、新开会话。
- 微信订阅消息推送额度自动补充（上限 200），订阅成功/开始下载/入库完成提醒。
- 主题：12 色主题色板 + 日间/夜间/跟随系统，全局毛玻璃风格。
- 不再包含：绑定 NAS 页面、网关管理页面、`relay.js` 端到端中转代码、`pages/relay`、`pages/gateway`。

## 安装教程

### 1. 部署小程端

1. 克隆本仓库或下载源码，用微信开发者工具导入。
2. 修改 `utils/config.js`：
   ```js
   module.exports = {
     baseUrl: 'https://mp.example.com', // 你的 MoviePilot 直连 HTTPS 地址
     pluginId: 'AgentTrust',            // 或 AgentTrustGateway
     subscribeTemplateId: '你的订阅消息模板ID'
   };
   ```
3. 微信公众平台 → 开发管理 → 开发设置 → 服务器域名：把 `baseUrl` 域名加入 **request 合法域名**。
4. 上传代码 → 设为体验版/正式版；或使用 `miniprogram-ci` 上传（见 `docs/deploy.md`）。

### 2. 安装 MoviePilot 插件

- 插件市场索引 `https://github.com/chendouzi111/MoviePilot-Plugins` → 安装 `AgentTrust`（微信直连标准版，2.2.0）或 `AgentTrustGateway`（微信直连网关版，1.2.0）。
- 在插件配置中填写授信用户、微信小程序 AppID/AppSecret/订阅消息模板 ID（用于推送与 openid 绑定）。
- 如果使用直连网关版并需要自动 HTTPS/证书：再打开其 ESA 自动配置开关并填写阿里云/域名信息。

## 使用教程

1. 打开小程序 → 直接进入「MP小程序直连版」登录页 → 输入 MoviePilot 账号密码。
2. 登录后进入聊天页；普通用户可以进行搜索/订阅/查看下载/入库/通知；管理员额外拥有站点/插件/系统/MP 设置等管理卡片；授信用户/管理员可进入智能体模式。
3. 点击顶部身份胶囊可修改密码 / 切换账号 / 退出账号；退出账号会回到登录页并清除本机记住的账号密码。
4. 微信订阅消息：按提示授权；插件后台扫描 outbox 推送通知。

详细步骤：[docs/usage.md](docs/usage.md)。

## 接口与依赖

- 小程序界面调用 MoviePilot 原生 API（登录/媒体/订阅/下载/入库/智能体/系统设置/插件）以及直连插件 API。
- 直连插件接口文档：见配套插件仓库（`moviepilot-agenttrust` / `moviepilot-agenttrust-gateway`）的 `docs/api.md`。
- 本仓库不包含任何真实域名、AppID、AppSecret、模板 ID 或用户数据；`project.config.json` 使用 `touristappid`。

## 项目架构

```text
pages/
├─ login/        登录页（首屏；直连 MoviePilot 账号登录）
└─ chat/         聊天与全部功能卡片（媒体/订阅/下载/入库/通知/站点/插件/系统/智能体）
utils/
├─ config.js     baseUrl、pluginId、订阅模板 ID（部署时修改）
├─ api.js        直连请求封装（JWT、401 处理、AgentTrust/AgentTrustGateway 插件 ID 重写与 404 回退）
├─ auth.js       token/用户本地存储
├─ theme.js      全局主题（外观 + 12 色 + 毛玻璃）
└─ utf8.js       流式 UTF-8 解码
```

连接架构：
```text
MP小程序直连版 ──HTTPS(JSON + JWT)──▶ MoviePilot v3（原生 API + AgentTrust / AgentTrustGateway 插件 API）
                                          └─ 本机 PT 站点 / 下载器 / 通知 outbox / 微信 API
```

详细架构：[docs/architecture.md](docs/architecture.md)。

## 版本历史

- **v3.1.0（当前）**：智能助手权限改用 MoviePilot 用户管理统一的 `permissions.agent`（兼容插件 `/check` 回退）；
- v3.0.0：以公共版最新界面/功能为基线，去除 NAS 绑定与网关相关页面/代码；首屏直接登录 MoviePilot；直连插件 ID 自动重写与回退；`AgentTrust`/`AgentTrustGateway` 配合。

## 与 MP小程序公共版区别

| 项目 | MP小程序直连版（本仓库） | MP小程序公共版 |
| --- | --- | --- |
| 打开首屏 | MoviePilot 登录页 | 绑定 NAS / 站点选择页 |
| 连接方式 | 小程序直接访问 MoviePilot | 经 Relay Gateway 端到端中转 |
| NAS 绑定/扫码配对 | 无 | 有 |
| 网关管理页面 | 无 | 有 |
| 后续功能（聊天/搜索/订阅/下载/通知/管理/智能体） | 核心功能与公共版一致 | 同左 |
| 配套插件 | 微信直连标准版 / 微信直连网关版 | 微信互联标准版 / 微信互联网关版 |
| 公网要求 | MoviePilot 需可 HTTPS 访问（可用 ESA） | Gateway 需公网；NAS 无需公网 |

## 隐私与安全

- 用户 JWT 仅保存在小程序本地缓存；不经过第三方中转服务器。
- AppSecret 只保存在 MoviePilot 插件配置中；本仓库不含任何密钥。
- 记住账号密码只存本机小程序缓存，退出账号会清除。
