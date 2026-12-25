# 安装教程（MP小程序直连版）

## 1. 准备

- MoviePilot v3 已运行，并可通过 HTTPS 从手机访问你的 MoviePilot（反向代理/公网服务器，或使用「微信直连网关版」+ 阿里云 ESA）。
- 微信小程序 AppID（可复用已有小程序/新建）及订阅消息模板 ID。
- 微信开发者工具或 miniprogram-ci 上传私钥（本机使用，不入仓库）。

## 2. 安装 MoviePilot 插件

1. 插件市场索引：`https://github.com/chendouzi111/MoviePilot-Plugins`。
2. 搜索「微信直连标准版」`AgentTrust` 2.2.0（或「微信直连网关版」`AgentTrustGateway` 1.2.0）安装并启用。
3. 配置：
   - 授信用户（普通用户中可使用智能体的人；管理员默认可用）；
   - 微信小程序 AppID / AppSecret / 订阅消息模板 ID / 跳转版本（用订阅消息推送时需要）；
   - 站点签到由插件内置独立签到核心完成，无需额外安装 `PTSiteSignIn` 等第三方插件。

> 若使用「微信直连网关版」的 ESA 自动配置，另在插件页打开 ESA 开关并填写阿里云 AccessKey、DDNS/回源域名、回源端口等，等待证书申请完成。

## 3. 配置小程序

1. 导入本仓库到微信开发者工具；按需修改 `project.config.json` 的 AppID（仓库默认 `touristappid` 仅占位）。
2. 修改 `utils/config.js`：
   - `baseUrl`：MoviePilot 公开 HTTPS 地址（如 `https://mp.example.com`）；
   - `pluginId`：默认 `AgentTrust`；若只安装网关版可写 `AgentTrustGateway`（不写也会自动回退）；
   - `subscribeTemplateId`：订阅消息模板 ID（不需要推送可留空）。
3. 微信公众平台 → 开发管理 → 开发设置 → 服务器域名：把 `baseUrl` 域名加入 request 合法域名（以及 uploadFile/downloadFile 若用到）。
4. 上传代码：开发者工具「上传」或 `miniprogram-ci`（见 `docs/deploy.md`）；在公众平台设为体验版/正式版并添加体验成员。

## 4. 验证

- 打开小程序 → 应直接显示「MP小程序直连版」登录页，显示直连服务器地址。
- 登录成功 → 进入聊天页；管理员/授信用户可进智能体；`/api/v1/plugin/AgentTrust/check` 返回正确身份。
- 普通用户搜索并订阅一部影片，能在“我的订阅”看到。
- 若登录报网络错误：检查 request 合法域名、HTTPS 证书、`baseUrl` 可达性。

## 5. 发布注意（个人主体）

- 个人主体小程序未备案时只能发布为体验版；正式版需先完成小程序备案并通过审核。
- 体验版不对外搜索，需要把使用者加入体验成员（≤15 人）并分享体验版二维码。
