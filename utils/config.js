// 服务端地址：填写你的 MoviePilot 反向代理地址（必须 HTTPS，且域名已完成 ICP 备案）
// 并在微信公众平台「开发管理 → 开发设置 → 服务器域名」加入 request 合法域名
module.exports = {
  baseUrl: 'https://mp.example.com',
  // 微信订阅消息模板 ID（微信公众平台「订阅消息」中申请，例如「新电视剧订阅通知」）
  // 留空则小程序不会弹出订阅授权（其余功能不受影响）
  subscribeTemplateId: ''
};
