// 登录页（直连版）：使用 MoviePilot 账号登录，成功后进入聊天页
const config = require('../../utils/config');
const auth = require('../../utils/auth');
const themeUtil = require('../../utils/theme');

// 本机记住账号密码（只存在这台手机的小程序本地缓存）
const KEY_REMEMBER = 'mp_login_remember';

Page({
  data: {
    username: '',
    password: '',
    remember: false,
    loading: false,
    error: '',
    server: '',
    theme: 'light',
    themeStyle: ''
  },

  onLoad() {
    this.themeCfg = themeUtil.load();
    themeUtil.applyToPage(this);
    themeUtil.hookSystem(this);
    this.setData({ server: String(config.baseUrl || '').replace(/^https?:\/\//, '').replace(/\/$/, '') });
    if (auth.getToken()) {
      wx.reLaunch({ url: '/pages/chat/chat' });
      return;
    }
    this.restoreRemembered();
  },

  restoreRemembered() {
    try {
      const saved = wx.getStorageSync(KEY_REMEMBER) || null;
      if (saved && saved.username) {
        this.setData({ username: saved.username, password: saved.password || '', remember: true });
      }
    } catch (e) {
      // 忽略读取失败
    }
  },

  applyTheme() {
    themeUtil.applyToPage(this);
  },

  onUsernameInput(e) {
    this.setData({ username: e.detail.value, error: '' });
  },

  onPasswordInput(e) {
    this.setData({ password: e.detail.value, error: '' });
  },

  onRememberChange(e) {
    const checked = !!(e && e.detail && e.detail.value);
    this.setData({ remember: checked });
    if (!checked) this.clearRemembered();
  },

  rememberCredentials(username, password) {
    try {
      wx.setStorageSync(KEY_REMEMBER, { username, password });
    } catch (e) {
      // 忽略写入失败
    }
  },

  clearRemembered() {
    try {
      wx.removeStorageSync(KEY_REMEMBER);
    } catch (e) {
      // 忽略
    }
  },

  applyLoginResponse(statusCode, body, username, password) {
    body = body || {};
    if (statusCode === 200 && body.access_token) {
      auth.setAuth(body.access_token, {
        user_id: body.user_id,
        user_name: body.user_name || username,
        super_user: !!body.super_user,
        avatar: body.avatar || '',
        level: body.level || 0
      });
      if (this.data.remember) this.rememberCredentials(username, password);
      else this.clearRemembered();
      wx.reLaunch({ url: '/pages/chat/chat' });
      return;
    }
    let message = '登录失败，请检查账号和密码';
    if (body.detail) {
      message = typeof body.detail === 'string' ? body.detail : (body.detail.message || message);
    } else if (body.message) {
      message = body.message;
    }
    this.setData({ loading: false, error: message });
  },

  onSubmit(e) {
    // 同时兼容 form 提交值和页面 data（iOS 自动填充/系统快捷输入可能只写入原生输入框）
    const detail = (e && e.detail && e.detail.value) || {};
    const username = String(detail.username !== undefined && detail.username !== '' ? detail.username : (this.data.username || '')).trim();
    const password = String(detail.password !== undefined && detail.password !== '' ? detail.password : (this.data.password || ''));
    if (!username || !password) {
      this.setData({ error: '请输入账号和密码' });
      return;
    }
    if (this.data.loading) return;
    this.setData({ loading: true, error: '', username, password });
    const body = 'username=' + encodeURIComponent(username) + '&password=' + encodeURIComponent(password);
    wx.request({
      url: config.baseUrl + '/api/v1/login/access-token',
      method: 'POST',
      header: { 'Content-Type': 'application/x-www-form-urlencoded' },
      data: body,
      timeout: 30000,
      success: (res) => {
        this.applyLoginResponse(res.statusCode, res.data || {}, username, password);
      },
      fail: (err) => {
        this.setData({ loading: false, error: '网络错误：' + ((err && err.errMsg) || '请稍后重试') });
      }
    });
  }
});
