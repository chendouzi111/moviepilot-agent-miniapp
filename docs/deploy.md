# 部署指南

本文从零说明如何把 MoviePilot 智能体小程序 + AgentTrust 插件跑起来。假设你已经有一个可用的 MoviePilot v3 实例。

## 0. 前置条件与部署方式

### 推荐方案：公网服务器 + Tailscale 反向代理（本项目实际使用）

不需要把 NAS 直接暴露到公网，具体做法：

1. **组网**：NAS（如 fnOS）和一台有公网 IP 的云服务器都安装 Tailscale，登录同一个 tailnet。两台设备各自获得 `100.x.x.x` 的 Tailscale 虚拟局域网 IP；二者通常自动直连，延迟很低，并且流量端到端加密。
2. **反向代理**：在公网服务器的 Nginx 上配置反向代理，把请求转发到 **NAS 的 Tailscale IP + MoviePilot 端口**（例如 `http://100.73.x.x:3000`）。TLS 在公网服务器上终结。
3. **域名与证书**：域名已完成 **ICP 备案**，并在服务器上申请 **免费 SSL 证书**（如 Let's Encrypt 或云厂商免费证书），配置 HTTPS。
4. **访问链路**：微信客户端 → `https://你的域名`（HTTPS）→ 公网服务器 Nginx → Tailscale 加密隧道 → NAS 的 MoviePilot。

这样公网只需开放服务器的 443（以及 80 跳转），NAS 无需公网 IP、无需做端口映射；Tailscale 保证服务器到 NAS 的加密与低延迟，Nginx 负责证书和 SSE 反代。

### 没有公网 IP / 服务器时

也可以用内网穿透（frp、cloudflared、花生壳等）把 NAS 服务映射到公网，理论上能实现同样效果；但流量需要经过第三方中转或隧道，**安全性和响应速度取决于穿透服务**，SSE 长连接也更容易受中转稳定性影响，因此不作为首选。

### 其它前提

- MoviePilot v3（`system_version >= 3.0.0`，本项目在 v3.3.7 验证），Web 智能体已配置可用模型并能正常对话。
- 一个 **已完成 ICP 备案的域名** 和有效 **HTTPS 证书**。
- 一个微信小程序账号（个人主体可用，本项目不使用 `web-view` 等个人主体受限能力；个人认证的备案与体验版限制见下文 3.1 / 3.2）。
- 可选：社区插件 `PTSiteSignIn`（站点签到）与 `PTDepilerMp`（PT 站点保号状态），仅影响对应功能卡片。

## 1. 部署 MoviePilot 与反向代理

MoviePilot 可直接用官方 Docker Compose 部署在 NAS 上；数据库建议 PostgreSQL 18（本项目在 PG 18 上验证过升级与数据完整性）。重点是小程序通过 HTTPS 域名访问，且 SSE 流式接口不能被代理缓冲。

### 1.1 打通 Tailscale

```bash
# NAS 与公网服务器分别安装 tailscale 并登录同一个账号
tailscale up
tailscale status        # 记下 NAS 的 100.x.x.x 地址
tailscale ping <NAS 名称>   # 确认两者直连、延迟低
```

公网服务器需要能访问 NAS 的 Tailscale IP；只需放行公网 443/80，不开放 NAS 的 3000 端口到公网。

### 1.2 Nginx 示例（在公网服务器上）

```nginx
server {
    listen 443 ssl http2;
    server_name mp.example.com;

    # 免费证书（Let's Encrypt：certbot --nginx -d mp.example.com；或云厂商免费证书）
    ssl_certificate     /path/to/fullchain.pem;
    ssl_certificate_key /path/to/privkey.pem;

    # 小程序上传 / 下载海报等可能稍大，按需调整
    client_max_body_size 50m;

    location / {
        # NAS 的 Tailscale IP + MoviePilot 端口（不是公网 IP）
        proxy_pass http://100.73.x.x:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # SSE（/api/v1/message/agent/stream）必须关闭缓冲，否则小程序收不到增量
        proxy_buffering off;
        proxy_request_buffering off;
        proxy_cache off;
        gzip off;
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
    }
}

server {
    listen 80;
    server_name mp.example.com;
    return 301 https://$host$request_uri;
}
```

> 如果 Nginx 和 MoviePilot 在同一台 NAS 上，`proxy_pass` 也可以写 `http://127.0.0.1:3000`；如果采用公网服务器 + Tailscale 方案，就写 NAS 的 `100.x.x.x:3000`。
>
> 如果遇到微信开发者工具 `ERR_CONNECTION_RESET` / `request:fail`：先用手机 4G/5G 和 `curl -v https://mp.example.com/api/v1/system/ping` 交叉验证；确认域名备案、HTTPS 证书链完整、没有被公司代理拦截。使用 HTTP/3（`listen 443 quic` + `Alt-Svc: h3`）时如果客户端网络不稳，可以先关闭 QUIC 排除变量。

## 2. 安装 AgentTrust 插件

> AgentTrust 插件的完整说明与接口文档在独立仓库：[chendouzi111/moviepilot-agenttrust](https://github.com/chendouzi111/moviepilot-agenttrust)。

### 2.1 放到本地插件仓库

在 `config/app.env` 设置：

```env
PLUGIN_LOCAL_REPO_PATHS='/config/local-plugins'
```

从插件仓库 [moviepilot-agenttrust](https://github.com/chendouzi111/moviepilot-agenttrust) 获取插件源码，把它**根目录**下的 `package.v3.json` 与 `plugins.v3/` 复制到 MoviePilot 的 `config/local-plugins/`（对应容器内 `/config/local-plugins`）：

```text
/config/local-plugins/
├─ package.v3.json
└─ plugins.v3/agenttrust/
   ├─ __init__.py
   └─ agenttrust.png
```

重启 MoviePilot 或刷新插件列表。

### 2.2 安装 / 重装插件

在 MoviePilot 界面「插件 → 本地插件」找到 **智能体授信（AgentTrust）** 安装；或者用 API（`API_TOKEN` 在 `config/app.env`）：

```bash
curl -s "http://127.0.0.1:3000/api/v1/plugin/install/AgentTrust?force=true" \
  -H "X-API-KEY: <API_TOKEN>"
```

返回 `success: true` 即安装成功；若提示「插件变更正忙」，等几秒重试。

### 2.3 配置插件

在 MoviePilot「插件 → 智能体授信」里配置并保存：

| 配置项 | 说明 |
| --- | --- |
| 启用插件 | 打开后授信名单生效；关闭后所有普通用户都不能用智能体 |
| 授信用户 | 多选 MoviePilot 用户；被勾选的普通用户可使用智能体与订阅/下载管理。`super_user` 管理员始终可用 |
| 微信小程序 AppID | 用于 `jscode2session` 和订阅消息；留空则不推送，但其他功能正常 |
| 微信小程序 AppSecret | 仅保存在插件配置中；**不要**写进小程序或提交到 git |
| 订阅消息模板 ID | 微信公众平台申请的模板 ID；字段要求见下文 3.3 |
| 跳转版本 | 开发版 `developer` / 体验版 `trial` / 正式版 `formal`（推送卡片点开后跳 `pages/chat/chat`） |

等价的 API 配置方式：

```bash
curl -s -X PUT "http://127.0.0.1:3000/api/v1/plugin/AgentTrust" \
  -H "X-API-KEY: <API_TOKEN>" -H "Content-Type: application/json" \
  -d '{
    "enabled": true,
    "trusted_users": ["family_user"],
    "wechat_appid": "wx...",
    "wechat_appsecret": "...",
    "wechat_template_id": "...",
    "wechat_state": "trial"
  }'
```

### 2.4 可选插件

- **站点签到**：安装 `PTSiteSignIn`（PT站点签到，qingyukb，≥3.x）。AgentTrust 在运行时通过插件管理器取其实例，调用 `run_sign_in(False)` 并读取 `latest` 结果；未安装时卡片会提示「未找到已安装的站点签到插件」。
- **保号查询**：安装 `PTDepilerMp`（PT 站点保号状态，zyt0339，≥1.38.x，仓库 <https://github.com/zyt0339/MoviePilot-Plugins>）。AgentTrust 复用其规则和字段评估逻辑，现场刷新站点账号数据并计算缺口；未安装时卡片会提示需要该插件。

## 3. 微信公众平台配置

### 3.1 注册与认证

1. 注册小程序（个人主体即可），类目选择「工具 → 信息查询」。
2. 按微信公众平台指引完成**个人认证**。个人认证小程序无法使用 `web-view` 等个人主体受限能力；本项目全部是原生页面与普通网络请求，因此不受影响。
3. 在「开发管理 → 开发设置」记录 **AppID** 与 **AppSecret**，填入插件配置。
4. 在「开发管理 → 开发设置 → 服务器域名」把 `https://mp.example.com` 加入 **request 合法域名**（要求 HTTPS 443，且域名已 ICP 备案）。
5. **小程序备案**：发布正式版之前，必须在微信公众平台完成小程序备案（提交主体、负责人、服务内容等信息，等待管局审核）。

> **重要：个人认证且未完成小程序备案时，只能发布和使用「体验版」，无法发布正式版。** 正式版必须先去完成小程序备案，再提交审核发布。

### 3.2 体验版与使用成员（个人认证小程序的限制）

- 个人认证小程序如果还没有做小程序备案，只能把代码上传为**体验版**来使用。
- 体验版**必须在小程序后台「成员管理 → 体验成员」逐个添加使用者的微信号**（通常上限 15 人）；只有被添加的成员才能打开体验版（通过体验版二维码 / 分享链接）。
- 体验版**不会出现在微信搜索中，未被添加的微信用户无法搜索或直接使用**，这一点和常规已发布的小程序不同。
- 体验版已可完整测试登录、智能体对话、卡片订阅、订阅消息授权与推送；此时插件配置的「跳转版本」填 `trial`。
- 每次重新上传代码后，需要在「版本管理」把新版本重新设为体验版；体验成员名单保持不变。
- 完成小程序备案、提交审核并通过发布正式版后，其他用户才可以常规搜索/扫码使用；届时把插件配置的「跳转版本」改为 `formal`。

### 3.3 订阅消息模板（可选，用于微信服务通知）

1. 在「订阅消息」选用 / 申请一个一次性订阅模板，推荐「新电视剧订阅通知」或字段键名一致的模板。
2. 插件发送时使用以下字段（如果模板键名不同，需要修改插件仓库 `plugins.v3/agenttrust/__init__.py` 中 `_wx_prepare_payload` 的键名）：

| 字段 | 类型 | 内容 |
| --- | --- | --- |
| `thing1` | thing | 名称（片名） |
| `thing2` | thing | 演员（最多 3 位，≤20 字） |
| `character_string4` | character_string | 评分（如 `8.9`，无评分时 `N/A`） |
| `time6` | time | 通知时间（北京时间 `YYYY年MM月DD日 HH:MM`） |
| `thing5` | thing | 备注（订阅成功 / 开始下载 / 入库完成） |

3. 把模板 ID 填入插件配置和 `utils/config.js` 的 `subscribeTemplateId`，两者必须是同一个模板。

> 推送触发点：用户点了订阅且订阅成功、下载开始、媒体入库完成（来源于 MP 的 outbox 事件）。只有已在小程序里点过 🔔 / 授权并绑定了 openid、且还有额度的用户会收到；额度耗尽时微信返回 `43101`。

## 4. 小程序配置与调试

1. 打开微信开发者工具，导入本仓库根目录。
2. 把 `project.config.json` 的 `appid` 从 `touristappid` 改成你的小程序 AppID。
3. 打开 `utils/config.js`，填写：

   ```js
   module.exports = {
     baseUrl: 'https://mp.example.com',
     subscribeTemplateId: '你的订阅消息模板 ID'
   };
   ```

   `subscribeTemplateId` 留空时，小程序不会弹订阅授权，其余功能不受影响。

4. 真机调试：用管理员账号登录 → 输入一句话确认智能体回复正常；用普通用户登录 → 左侧「功能」只有「功能」分组，搜索片名出现卡片并订阅成功。
5. 体验版：工具栏「上传」→ 微信公众平台「版本管理」设为体验版 → 在「成员管理 → 体验成员」添加使用者的微信号 → 成员用微信打开体验版二维码即可测试（开发者工具只能看到订阅弹窗，不代表真实额度）。
6. 正式版（需先完成小程序备案并审核通过）：发布后把插件配置的「跳转版本」从 `trial` 改为 `formal`。

### 小程序里需要确认的交互路径

- 登录：MoviePilot 账号密码 → `POST /api/v1/login/access-token` → 本地保存 `mp_token` / `mp_user`。
- 进入聊天：`GET /api/v1/plugin/AgentTrust/check` 决定是否允许智能体；管理员自动 `allowed: true`。
- 智能体会话：`GET /api/v1/message/agent/sessions` → 最近会话详情 → `POST /api/v1/message/agent/stream`（SSE）。
- 退出小程序后重新打开：会记住上次模式（智能体 / 基础）；若智能体仍在后台执行（`is_processing: true`），顶部显示 ⏳ 并自动轮询，完成后刷新最终回复。
- 功能卡片：输入栏左下「功能」→ 按角色显示 功能 / 管理 / 站点 / 系统 / 智能体 分组。

## 5. 常见问题与排查

| 现象 | 可能原因与处理 |
| --- | --- |
| 登录报 `网络错误：request:fail` / 开发者工具 `ERR_CONNECTION_RESET` | 先用 `curl` 与手机流量确认域名可达。检查备案、HTTPS 证书、Nginx 监听、是否被办公网/代理拦截、是否因 HTTP/3（`Alt-Svc: h3`）导致部分网络重置；关掉 `quic` 试试 |
| 智能体回复一半后显示「（没有返回内容）」 | 旧版小程序未处理 `steering` 事件：上一轮任务仍在后台执行时又发送消息，后端把它并入正在跑的任务（SSE 只有 `start/steering/done`，无正文）。升级到当前小程序版本；也可在 ⏳ 提示条点「停止任务」后再发 |
| 重开小程序后“会话丢了” | 确认使用的是当前版本（记住上次模式 + 自动续接最近会话 + `is_processing` 轮询）；如果上次是普通本地会话，需要点「功能 → 进入智能体会话」 |
| MP 面板里插件提示「插件配置加载失败，请稍后重试」 | 如果之前调用过 `POST /api/v1/plugin/instance/{id}/enabled` 停用插件，会把插件实例卸载。用 AgentTrust 的 `POST /api/v1/plugin/AgentTrust/admin/plugin/toggle?id=<id>&enabled=1` 或 MP 面板重新启用；不要直接调用 `instance/{id}/enabled` |
| 普通用户打开功能面板提示 403 | MP 的 `/api/v1/dashboard/*`、`/api/v1/search/title` 对普通用户默认 403；小程序使用 `/api/v1/subscribe/`、`/api/v1/download/`、`/api/v1/history/transfer`、`/api/v1/media/search` 等普通用户可用接口 |
| 订阅消息推送失败 | 确认插件 AppID/AppSecret/模板 ID 均已配置且与小程序一致；确认用户绑定了 openid、有剩余额度；查看 MoviePilot 日志中 `微信推送` 相关报错（43101 = 无额度；40001/42001 会自动刷新 token 重试） |
| 保号查询提示需要安装插件 | 安装 `PTDepilerMp` 并启用，等 MP 插件加载完成后再点「开始查询」 |
| 站点签到提示未找到插件 | 安装并启用 `PTSiteSignIn` |

## 6. 升级与数据

- 插件配置、授信名单、微信 openid 绑定、推送额度台账保存在 MoviePilot 的插件数据中（数据库），升级插件代码不会清除。
- 更新插件代码后执行 `install?force=true` 热重载；插件版本升级与开发说明见插件仓库。
- 升级 MoviePilot 前先备份数据库；本项目在 PostgreSQL 18 上验证过数据完整性（订阅、下载历史、插件配置等均保留）。
