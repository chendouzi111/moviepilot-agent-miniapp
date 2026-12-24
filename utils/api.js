// MoviePilot API 请求封装（直连版）：自动附带用户 token，统一处理 401 与 {success, message, data} 信封
const config = require('./config');
const auth = require('./auth');

const DIRECT_PLUGIN_IDS = ['AgentTrust', 'AgentTrustGateway'];
const KNOWN_PLUGIN_IDS = ['AgentTrustRelay', 'AgentTrustRelayStd', 'AgentTrust', 'AgentTrustGateway'];

function toLogin() {
  auth.clearAuth();
  wx.reLaunch({ url: '/pages/login/login' });
}

function primaryPluginId() {
  const value = String((config && config.pluginId) || 'AgentTrust').trim();
  return DIRECT_PLUGIN_IDS.indexOf(value) >= 0 ? value : 'AgentTrust';
}

function rewritePluginUrl(url) {
  const text = String(url || '');
  const m = /^\/api\/v1\/plugin\/([^\/?]+)(.*)$/.exec(text);
  if (!m) return text;
  const pluginId = m[1];
  if (KNOWN_PLUGIN_IDS.indexOf(pluginId) < 0) return text;
  return '/api/v1/plugin/' + primaryPluginId() + m[2];
}

function alternatePluginUrls(url) {
  const m = /^\/api\/v1\/plugin\/([^\/?]+)(.*)$/.exec(String(url || ''));
  if (!m) return [];
  const current = m[1];
  return DIRECT_PLUGIN_IDS.filter((id) => id !== current).map((id) => '/api/v1/plugin/' + id + m[2]);
}

function rawRequest(options) {
  return new Promise((resolve, reject) => {
    const token = auth.getToken();
    const header = Object.assign({ 'Content-Type': 'application/json' }, options.header || {});
    if (token) header.Authorization = 'Bearer ' + token;
    wx.request({
      url: config.baseUrl + options.url,
      method: options.method || 'GET',
      data: options.data,
      header,
      timeout: options.timeout || 30000,
      success(res) {
        resolve({ statusCode: res.statusCode, body: res.data });
      },
      fail(err) {
        reject(new Error((err && err.errMsg) || '网络错误'));
      }
    });
  });
}

function handleResponse(statusCode, body, resolve, reject) {
  if (statusCode === 401) {
    toLogin();
    reject(new Error('登录已过期，请重新登录'));
    return;
  }
  if (statusCode >= 400) {
    const msg = (body && (body.message || (body.detail && (body.detail.message || body.detail)))) || ('请求失败（' + statusCode + '）');
    reject(new Error(typeof msg === 'string' ? msg : '请求失败'));
    return;
  }
  if (body && body.success === false) {
    reject(new Error(body.message || '请求失败'));
    return;
  }
  if (body && typeof body === 'object' && Object.prototype.hasOwnProperty.call(body, 'data')) {
    resolve(body.data);
    return;
  }
  resolve(body);
}

function request(options) {
  const opts = Object.assign({}, options || {});
  opts.url = rewritePluginUrl(opts.url);
  return rawRequest(opts).then((res) => {
    const alt = alternatePluginUrls(opts.url);
    if (res.statusCode === 404 && alt.length) {
      return rawRequest(Object.assign({}, opts, { url: alt[0] })).then((retry) => {
        if (retry.statusCode === 404 && alt.length > 1) {
          return rawRequest(Object.assign({}, opts, { url: alt[1] })).then((last) => new Promise((resolve, reject) => handleResponse(last.statusCode, last.body, resolve, reject)));
        }
        return new Promise((resolve, reject) => handleResponse(retry.statusCode, retry.body, resolve, reject));
      });
    }
    return new Promise((resolve, reject) => handleResponse(res.statusCode, res.body, resolve, reject));
  });
}

module.exports = { request };
