# 二次开发指南（小程序）

> AgentTrust 插件源码、接口实现与插件开发说明在独立仓库：[chendouzi111/moviepilot-agenttrust](https://github.com/chendouzi111/moviepilot-agenttrust)。

## 目录约定

- 仓库根目录就是小程序工程，直接导入微信开发者工具；没有 npm 依赖、没有构建步骤。
  - `utils/config.js`：唯一需要改的服务端地址与订阅消息模板 ID。
  - `pages/login/`：登录页（`POST /api/v1/login/access-token`）。
  - `pages/chat/`：全部功能都在这里：智能体 SSE、卡片搜索、通知、功能卡片面板（`menuGroups`：功能/管理/站点/系统/智能体，按身份显示）。
  - `pages/chat/chat.wxss`：双主题 CSS 变量；`THEME_PALETTE` 在 `chat.js` 顶部。

## 本地调试

1. 微信开发者工具导入仓库根目录，修改 `utils/config.js` 的 `baseUrl` 指向测试环境（开发阶段可勾选「不校验合法域名」）。
2. 修改 JS 后做语法检查：

   ```bash
   node --check pages/chat/chat.js
   node --check pages/login/login.js
   ```

3. 修改 WXML 后检查 `<view>` / `<block>` 标签配对；WXSS 检查花括号数量。
4. 上传体验版前确认 `project.config.json` 的 `appid` 与 `utils/config.js` 都已改回自己的正式值。

## 关键实现约定（避免踩坑）

- **智能体会话续接**：按用户名记住上次模式（`mp_chat_mode_<username>`）；重开小程序直接回到智能体会话并加载最近会话。若会话详情 `is_processing: true`，顶部显示 ⏳ 并每 3 秒轮询，完成后整体重渲染 `messages`；提供「停止任务」→ `POST /api/v1/message/agent/sessions/{sid}/stop`。
- **退出小程序不取消后台任务**：MoviePilot WebAgent 在 SSE 断开后仍继续执行，重新进入时历史里可能还没有正在跑的那一轮，不要误判为“会话丢了”。
- **steering 事件**：上一轮仍在执行时新消息会被并入当前任务，SSE 返回 `start` + `steering` + `done`，没有正文；必须处理 `steering` 事件（写入「已作为补充消息并入正在执行的上一轮任务…」，结束当前气泡并开始轮询），否则界面会出现空白助手气泡。
- **SSE 流式整理**：`delta` 阶段只做字符串拼接，在 `finishStream`（包括出错分支）里统一整理换行与 trim，避免每个分片跑正则。
- **微信订阅消息额度**：`wx.requestSubscribeMessage` 只能在用户点击的同步调用栈里触发；一次性模板每允许一次 +1 条额度。不要尝试在 `onLoad`/定时器里调用，也不要依赖前端循环多次弹窗。当前实现：`wx.getSetting({withSubscriptions:true})` 判断是否「总是保持以上选择」→ 页面根节点 `bindtap="onPageTap"` 捕获任意点击 → 已总是允许时并发补到 200 次（`AUTO_PUSH_TARGET`），未勾选时首次只弹一次并引导勾选。模板 ID 为空时直接跳过订阅逻辑。
- **普通用户接口 403**：`/api/v1/dashboard/*`、`/api/v1/search/title` 只对管理员/高权限开放；基础用户统计改用列表接口自身数据聚合，基础搜索用 `/api/v1/media/search`。
- **个人主体小程序**：不要引入 `web-view` / 业务域名；本项目全部原生页面，类目「工具-信息查询」可过审。
- **素材**：`assets/` 下的 SVG 与 `icon.png` 为项目自带生成素材（banner / architecture / logo / icon），修改后可用任意 SVG 渲染器重新导出 PNG。

## 打包与发布检查清单

- [ ] `utils/config.js` 的 `baseUrl` 为正式 HTTPS 域名，`subscribeTemplateId` 与插件配置一致（或留空关闭订阅）
- [ ] `project.config.json` 的 `appid` 为正式 AppID
- [ ] 微信公众平台 request 合法域名已加入该 HTTPS 域名
- [ ] 用管理员与普通用户各走一遍：登录、智能体对话、卡片搜索订阅、功能卡片、订阅消息授权与推送
- [ ] 插件配置的「跳转版本」：体验阶段 `trial`，正式发布后 `formal`
- [ ] 仓库内没有任何真实凭据（API_TOKEN、AppSecret、服务器密码、私人域名）
