// 登录页：使用 MoviePilot 现有账号登录，成功后进入聊天页
const config = require('../../utils/config');
const auth = require('../../utils/auth');

Page({
  data: {
    username: '',
    password: '',
    loading: false,
    error: ''
  },

  onLoad() {
    // 已有登录态时直接进入聊天页
    if (auth.getToken()) {
      wx.reLaunch({ url: '/pages/chat/chat' });
    }
  },

  onUsernameInput(e) {
    this.setData({ username: e.detail.value, error: '' });
  },

  onPasswordInput(e) {
    this.setData({ password: e.detail.value, error: '' });
  },

  onSubmit() {
    const username = (this.data.username || '').trim();
    const password = this.data.password || '';
    if (!username || !password) {
      this.setData({ error: '请输入账号和密码' });
      return;
    }
    if (this.data.loading) return;
    this.setData({ loading: true, error: '' });
    wx.request({
      url: config.baseUrl + '/api/v1/login/access-token',
      method: 'POST',
      header: { 'Content-Type': 'application/x-www-form-urlencoded' },
      data: 'username=' + encodeURIComponent(username) + '&password=' + encodeURIComponent(password),
      timeout: 30000,
      success: (res) => {
        const body = res.data || {};
        if (res.statusCode === 200 && body.access_token) {
          auth.setAuth(body.access_token, {
            user_id: body.user_id,
            user_name: body.user_name || username,
            super_user: !!body.super_user,
            avatar: body.avatar || '',
            level: body.level || 0
          });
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
      fail: (err) => {
        this.setData({ loading: false, error: '网络错误：' + ((err && err.errMsg) || '请稍后重试') });
      }
    });
  }
});
