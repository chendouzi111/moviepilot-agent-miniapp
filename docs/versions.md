# 版本功能与区别（MP小程序直连版）

## 版本历史

| 版本 | 说明 |
| --- | --- |
| **v3.1.0（当前）** | 智能助手权限改用 MoviePilot 用户管理统一的 `permissions.agent`（兼容插件 `/check` 回退）；普通用户需在用户管理开启「智能助手」权限 |
| v3.0.0 | 直连版重新更新：以公共版最新界面/功能为基线，去掉 NAS 绑定/网关相关页面与中转代码；首屏直接登录 MoviePilot；插件 ID 自动重写与 404 回退；支持 `AgentTrust` / `AgentTrustGateway` |

## 与 MP小程序公共版区别

| 项目 | 直连版（本仓库） | 公共版（`mp-miniapp-public`） |
| --- | --- | --- |
| 首屏 | 登录 MoviePilot | 绑定 NAS / 站点列表 |
| 连接方式 | 直连 MoviePilot | Relay Gateway（端到端加密中转） |
| 页面 | login、chat | relay、login、chat、gateway |
| 配套插件 | `AgentTrust` / `AgentTrustGateway` | `AgentTrustRelayStd` / `AgentTrustRelay` |
| 功能卡片/智能体/主题/推送 | 核心功能与公共版一致（无 NAS 绑定/网关页） | 同左 |
| 公网要求 | MoviePilot HTTPS 域名 | Gateway 公网域名 |

## 配置项

`utils/config.js`：`baseUrl`、`pluginId`、`subscribeTemplateId`。
