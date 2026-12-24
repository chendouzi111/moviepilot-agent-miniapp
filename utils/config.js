// 服务端地址（需在小程序后台「开发管理 -> 开发设置 -> 服务器域名」加入 request 合法域名）
// 直连版：小程序直接连接 MoviePilot，不使用 NAS 绑定 / 中转网关。
module.exports = {
  // MoviePilot 直连地址（必须 HTTPS，且已备案）
  baseUrl: 'https://mp.example.com',
  // 直连插件 ID：默认微信直连标准版 AgentTrust；安装微信直连网关版时可改成 AgentTrustGateway
  pluginId: 'AgentTrust',
  // 微信订阅消息模板 ID：在微信公众平台「订阅消息」中申请后填写（留空则不弹出订阅授权）
  subscribeTemplateId: ''
};
