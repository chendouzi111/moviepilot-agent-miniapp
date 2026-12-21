// MoviePilot API 请求封装：自动附带用户 token，统一处理 401 与 {success, message, data} 信封
const config = require('./config');
const auth = require('./auth');

function toLogin() {
  auth.clearAuth();
  wx.reLaunch({ url: '/pages/login/login' });
}

function request(options) {
  return new Promise((resolve, reject) => {
    const token = auth.getToken();
    const header = Object.assign({ 'Content-Type': 'application/json' }, options.header || {});
    if (token) {
      header.Authorization = 'Bearer ' + token;
    }
    wx.request({
      url: config.baseUrl + options.url,
      method: options.method || 'GET',
      data: options.data,
      header,
      timeout: options.timeout || 30000,
      success(res) {
        if (res.statusCode === 401) {
          toLogin();
          reject(new Error('登录已过期，请重新登录'));
          return;
        }
        const body = res.data;
        if (res.statusCode >= 400) {
          const msg = (body && (body.message || (body.detail && (body.detail.message || body.detail)))) || ('请求失败（' + res.statusCode + '）');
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
      },
      fail(err) {
        reject(new Error((err && err.errMsg) || '网络错误'));
      }
    });
  });
}

module.exports = { request };
