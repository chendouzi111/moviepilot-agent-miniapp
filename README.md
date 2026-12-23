<p align="center">
  <img src="assets/banner.svg" alt="MoviePilot 智能体小程序" width="100%">
</p>

<h1 align="center">MoviePilot 智能体小程序</h1>

<p align="center">
  用微信小程序和 MoviePilot v3 后端，让家人也能用上自建影音 / 智能体助手。
</p>

<p align="center">
  <img src="assets/icon.png" width="88" alt="logo">
</p>

<p align="center">
  <a href="#功能特性">功能特性</a> ·
  <a href="#仓库结构">仓库结构</a> ·
  <a href="#依赖声明">依赖声明</a> ·
  <a href="#快速开始">快速开始</a> ·
  <a href="docs/deploy.md">部署指南</a> ·
  <a href="docs/api.md">接口说明</a> ·
  <a href="https://github.com/chendouzi111/moviepilot-agenttrust">插件仓库 ↗</a>
</p>

---

> ## ⚠️ 已停更（2026-12-23）
>
> 本项目是早期的**直连版**小程序：需要 NAS 有公网 IP / 域名（或内网穿透）并做反向代理，普通用户无法直接使用。
>
> 新项目已迁移到**共享版**：
> - 共享小程序：[chendouzi111/moviepilot-relay-miniapp](https://github.com/chendouzi111/moviepilot-relay-miniapp)
> - 配套插件 + 中转网关：[chendouzi111/moviepilot-agenttrust-relay](https://github.com/chendouzi111/moviepilot-agenttrust-relay)
>
> 新方案下普通用户**无需公网 IP、无需域名**，NAS 插件主动出站连接中转服务器，即可用小程序访问家里的 MoviePilot。本仓库仅保留历史代码，不再更新。

## 这是什么？

这是一个面向家庭 / 小圈子使用的 **MoviePilot 微信小程序**：

- 用 MoviePilot 现有账号登录；普通用户能搜索、订阅、看下载/入库记录和通知；被管理员设为「授信用户」后可以使用 MoviePilot 自带的 Web 智能体对话；管理员额外拥有站点、插件和系统管理卡片。
- 全部能力收在小程序原生页面与「功能卡片」里，**不使用 `web-view`**，个人主体小程序也能过审；不提供 MoviePilot 面板整站。
- 配套的 MoviePilot 插件 **AgentTrust（智能体授信）**在独立仓库维护：[chendouzi111/moviepilot-agenttrust](https://github.com/chendouzi111/moviepilot-agenttrust)。

> 设计目标：小程序给家人用时“打开 → 搜片 / 发一句 / 看一眼通知 → 关掉”，不需要长期挂着；因此订阅消息额度会在每次打开操作时自动补到 10 次；智能体会话在退出小程序后继续在后台执行，回到小程序会自动续接并刷新最终结果。

## 功能特性

### 角色与权限

| 角色 | 判定方式 | 能做什么 |
| --- | --- | --- |
| 管理员 | MoviePilot `super_user` | 全部能力，自动拥有智能体权限 |
| 授信用户 | AgentTrust 插件「授信用户」名单 | 普通用户能力 + 智能体会话 + 订阅/下载管理 |
| 普通用户 | 登录成功的其他 MP 账号 | 登录、基础会话、卡片搜索 / 订阅、下载 / 入库查看、通知、微信订阅消息绑定 |

### 智能体对话

- 登录后自动恢复最近一次 WebAgent 会话；记住上次是「智能体会话」还是「基础会话」，重开小程序不用重新切模式。
- SSE 流式输出，支持“正在思考…”状态、停止生成/断线兜底。
- 退出小程序不打断后台任务：会话详情带 `is_processing`，重新打开时顶部显示「⏳ 智能体正在执行上一轮任务…」，每 3 秒轮询，完成后自动刷新最终回复；也可以点「停止任务」中断（`POST /message/agent/sessions/{id}/stop`）。
- 上一轮还在跑时又发消息，后端会把它并入当前任务（`steering`）：界面显示「已作为补充消息并入正在执行的上一轮任务…」并自动轮询结果，不再出现空白的「（没有返回内容）」。
- 搜索结果以**卡片**呈现（海报 / 片名 / 评分 / 季集 / 主演 / 简介），点「订阅」直接下单，已订阅置灰；卡片支持翻页。

### 低频使用的推送额度自动累积

- 微信一次性订阅消息：用户每允许一次 = 一次下发额度，可累加、长期有效；但微信要求**必须由用户点击触发**，无法在后台静默获取。
- 做法：页面根节点监听任意点击，若剩余额度 < 10 就自动补充：
  - 用户勾选过「总是保持以上选择」：点一下并发补到 10 次（不弹窗）；平台若只放行部分调用，继续点会把剩余补满。
  - 第一次使用：自动弹一次授权框，接受 +1 并提示勾选「总是保持以上选择」；拒绝后本次打开不再打扰。
  - 手动点 🔔：已勾选总是允许时直接补满 10 次。
- 后端按用户登记额度台账（每人上限 50 条），并在「订阅成功 / 开始下载 / 入库完成」时通过微信订阅消息推送。

### 功能卡片（输入栏左侧「功能」按钮）

| 分组 | 卡片 | 可见角色 |
| --- | --- | --- |
| 功能 | 我的订阅 · 我的下载 · 入库记录 | 所有登录用户 |
| 管理 | 订阅管理（查看 / 删除） · 下载管理（暂停 / 继续 / 删除） | 管理员、授信用户 |
| 站点 | 站点状态 · 站点签到 · 保号查询 · 网络状态 | 管理员 |
| 系统 | 插件管理（启用 / 停用 / 重载） · 系统状态（版本 / CPU / 内存 / 存储） | 管理员 |
| 智能体 | 进入智能体会话 · 新开会话 · 退出智能体 | 管理员、授信用户 |

### 界面

- 白天 / 夜间双主题，跟随系统并可手动切换；白天底色 `#D1D1D6`，气泡与卡片为白色半透明毛玻璃质感；夜间 `#0D0E11`；主题色板取自 MoviePilot 前端（12 色）。
- 纯原生 WXML / WXSS / JS，没有 npm 依赖、没有构建步骤。

## 仓库结构

```text
.
├─ README.md
├─ LICENSE
├─ CHANGELOG.md
├─ assets/                       # 自动生成的素材（Logo / Banner / 架构图 / 图标）
│  ├─ logo.svg
│  ├─ icon.png
│  ├─ banner.svg
│  └─ architecture.svg
├─ docs/
│  ├─ deploy.md                  # 详细部署步骤（插件安装 / 域名 / 微信后台 / 小程序）
│  ├─ api.md                     # 小程序用到的 MoviePilot 接口与 SSE 协议
│  └─ development.md             # 二次开发、调试、发版注意事项
├─ app.js / app.json / app.wxss / theme.json / sitemap.json
├─ project.config.json           # 默认 touristappid，请改成自己的 AppID
├─ utils/                        # config.js（服务端地址与模板 ID）、api.js、auth.js、utf8.js
└─ pages/
   ├─ login/                     # MoviePilot 账号登录
   └─ chat/                      # 聊天、卡片搜索、通知、功能面板（全部能力都在这里）
```

## 系统架构

<p align="center">
  <img src="assets/architecture.svg" alt="系统架构图" width="100%">
</p>

### 部署拓扑：公网服务器 + Tailscale 反向代理（实际使用方式）

本项目实际采用的是 **公网服务器 + Tailscale 反向代理** 方案，NAS 本身不直接暴露到公网：

1. 一台有**公网 IP 的云服务器**和 NAS 都安装 **Tailscale**，加入同一个 tailnet；两台设备各自拥有 `100.x.x.x` 的虚拟局域网 IP，通常直连，**延迟低且流量端到端加密**。
2. 在云服务器的 Nginx 上配置反向代理，代理目标是 **NAS 的 Tailscale 虚拟局域网 IP + MoviePilot 服务端口**（例如 `proxy_pass http://100.73.x.x:3000`）。TLS 在公网服务器终结。
3. 域名已完成 **ICP 备案**，并在服务器上申请了**免费 SSL 证书**（如 Let's Encrypt 或云厂商免费证书）配置 HTTPS。
4. 访问链路：**微信客户端 → HTTPS（域名 + 443）→ 公网服务器 Nginx → Tailscale 加密隧道 → NAS 的 MoviePilot**。

好处：公网只开放服务器的 443/80，NAS 无需公网 IP、无需端口映射；Tailscale 负责服务器到 NAS 的加密与低延迟，Nginx 负责证书与 SSE 反代。

> 如果没有公网 IP 或服务器，使用内网穿透（frp、cloudflared、花生壳等）理论上也能实现同样效果；但流量需要经第三方中转或隧道，**安全性和响应速度无法保证**（取决于穿透服务与带宽），SSE 长连接也更易受中转稳定性影响，因此不作为首选。

详细步骤和 Nginx 示例见 [docs/deploy.md](docs/deploy.md#0-前置条件与部署方式)。

## 依赖声明

| 依赖 | 是否需要 | 说明 |
| --- | --- | --- |
| **MoviePilot v3** | 必需 | 本项目在 v3.3.7 验证；需要 Web 智能体可用、已配置 AI 模型；PostgreSQL / Redis 随 MoviePilot 部署 |
| **AgentTrust（智能体授信）插件** | 必需 | 独立仓库：[chendouzi111/moviepilot-agenttrust](https://github.com/chendouzi111/moviepilot-agenttrust)（v1.4.1，兼容 `system_version >= 3.0.0`）；提供授信名单、通知、微信推送、站点 / 插件 / 系统管理接口 |
| **PTSiteSignIn（PT 站点签到）** | 可选 | 社区插件（qingyukb，≥3.x，本项目适配 3.1.17）；仅「站点签到」卡片需要，未安装时卡片提示「未找到已安装的站点签到插件」 |
| **PTDepilerMp（PT 站点保号状态）** | 可选 | 社区插件（zyt0339，≥1.38.x，[仓库](https://github.com/zyt0339/MoviePilot-Plugins)，本项目适配 1.38.18）；仅「保号查询」卡片需要，未安装时卡片给出提示 |
| 已备案域名 + HTTPS 反向代理 | 必需 | 小程序 request 合法域名要求 HTTPS，SSE 需关闭代理缓冲 |
| 微信小程序账号 | 必需 | 类目「工具-信息查询」；个人主体可用但不能使用 `web-view`；启用推送需要申请订阅消息模板。**个人认证且未做小程序备案时只能发布和使用体验版**，详见[小程序申请与发布流程](#小程序申请与发布流程个人认证注意) |
| 微信订阅消息模板 | 可选 | 不填模板 ID 时不会弹授权，其余功能正常；模板字段要求见 [docs/deploy.md](docs/deploy.md) |

小程序本身**不依赖任何 npm 包**；插件依赖关系详见插件仓库 README。

## 快速开始

> 完整步骤、Nginx 配置、微信后台设置与排查见 [docs/deploy.md](docs/deploy.md)。

### 1. 安装插件

先按插件仓库 [moviepilot-agenttrust](https://github.com/chendouzi111/moviepilot-agenttrust) 的 README 安装并启用 **AgentTrust**，并在 MoviePilot 插件配置里：

- 勾选「启用插件」；
- 把需要智能体权限的普通用户加入「授信用户」；
- 如需微信推送，填写小程序 AppID / AppSecret / 订阅消息模板 ID / 跳转版本。

### 2. 配置并导入小程序

1. 用微信开发者工具导入本仓库根目录。
2. 修改 `project.config.json` 的 `appid` 为你自己的小程序 AppID。
3. 修改 `utils/config.js`：

   ```js
   module.exports = {
     baseUrl: 'https://mp.example.com',        // 你的 MoviePilot HTTPS 地址
     subscribeTemplateId: '你的订阅消息模板ID' // 留空则关闭订阅授权，其余功能正常
   };
   ```

4. 在微信公众平台「开发管理 → 开发设置 → 服务器域名」把 `https://mp.example.com` 加入 **request 合法域名**。
5. 编译预览 / 上传体验版；在「成员管理」里添加体验成员（上限 15 人）。

### 3. 验证

- 用 MoviePilot 管理员账号登录小程序 → 输入栏左侧「功能」应出现全部 5 个分组；发送一句话应进入/恢复智能体会话。
- 用未授信的普通账号登录 → 仅「功能」分组 + 基础会话；搜索片名 → 出现卡片并可订阅。
- 管理员在插件配置里把普通账号加入「授信用户」并保存 → 普通账号重新进入即可使用智能体与订阅/下载管理。
- 点右上角 🔔 按提示开启一次订阅消息；之后每次打开操作时观察 🔔 数字自动补到 10（首次需要勾选「总是保持以上选择」）。

## 小程序申请与发布流程（个人认证注意）

1. **注册小程序**：在微信公众平台注册小程序（个人主体即可），类目选择「工具 → 信息查询」。
2. **个人认证**：按平台指引完成个人主体认证。个人认证小程序不能使用 `web-view` 等受限能力；本项目全部为原生页面 + 普通网络请求，不受影响。
3. **配置 AppID / 服务器域名**：在「开发管理 → 开发设置」获取 AppID / AppSecret（填入插件配置），把 `https://你的域名` 加入 **request 合法域名**（需 HTTPS 443 且域名已 ICP 备案）。
4. **个人认证只能先发布体验版**：**个人认证且未完成小程序备案时，只能发布和使用「体验版」，无法发布正式版。** 正式版需要先完成**小程序备案**（微信公众平台「小程序备案」，提交主体、负责人、服务内容等资料并经管局审核），再提交代码审核发布。
5. **体验版必须添加使用成员**：在小程序后台「成员管理 → 体验成员」里逐个添加使用者的微信号（通常上限 15 人）。只有被添加的成员才能通过你分享的体验版二维码 / 链接打开；**体验版不会出现在微信搜索里，其他未被添加的微信用户无法搜索或直接使用**，这与常规已上线小程序不同。
6. **跳转版本**：体验版阶段把插件配置的「跳转版本」设为 `trial`；完成备案并发布正式版后再改为 `formal`。
7. 每次重新上传代码后，需要在「版本管理」重新设为体验版；体验成员名单保持不变。详细操作见 [docs/deploy.md](docs/deploy.md#3-微信公众平台配置)。

## 常见问题

- **退出小程序后再发消息显示「（没有返回内容）」**：上一轮任务仍在后台跑，新消息被后端并入（`steering`），旧版没有处理该事件。当前版本已支持后台任务轮询 + `steering` 提示；重新打包上传即可。
- **在小程序停用插件后，MoviePilot 面板提示「插件配置加载失败」**：不要用 `POST /api/v1/plugin/instance/{id}/enabled` 停用插件（会卸载实例）。AgentTrust 的启停接口走配置 `enabled` 位并回读校验，详见插件仓库文档。
- **微信开发者工具报 `ERR_CONNECTION_RESET` / `request:fail`**：先用手机真机或 `curl` 验证域名可访问；再检查域名是否完成 ICP 备案、HTTPS 证书是否有效、是否被代理/公司网络拦截、Nginx 是否开启了 HTTP/3（可先关掉 `listen 443 quic` 与 `Alt-Svc` 排除干扰）。
- **普通用户调用 `/api/v1/dashboard/*` 报 403**：MP 权限设计；普通用户统计改用 `/subscribe/`、`/download/`、`/history/transfer`、`/media/search` 等普通用户可用接口。
- **订阅消息下发返回 43101**：用户没有可用额度；让用户打开小程序点任意处补满（或点 🔔），并确认勾选了「总是保持以上选择」。

## 安全说明

- 本仓库**不包含任何凭据**：`baseUrl`、`subscribeTemplateId`、`appid` 均为占位值，需要部署时自行填写。
- 小程序 token 保存在微信本地存储 `mp_token` / `mp_user`，退出登录即清除；接口统一走 `Authorization: Bearer`。
- 管理类接口由 AgentTrust 插件侧再次校验 MoviePilot `super_user`，普通 Bearer 用户无法越权调用。
- 请务必使用 HTTPS，不要把 MoviePilot 的 `API_TOKEN` 写入小程序前端。

## 文档

- [docs/deploy.md](docs/deploy.md) — 从零部署：插件安装 / 域名与 Nginx / 微信公众平台 / 小程序调试与发布
- [docs/api.md](docs/api.md) — 小程序用到的 MoviePilot API、SSE 事件与 AgentTrust 接口契约
- [docs/development.md](docs/development.md) — 调试、发版检查清单与注意事项
- 插件仓库：[chendouzi111/moviepilot-agenttrust](https://github.com/chendouzi111/moviepilot-agenttrust)

## 许可证

[MIT](LICENSE) © chendouzi
