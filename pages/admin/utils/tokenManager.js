const CacheManager = require('../../../utils/cache.js');

const TOKEN_KEY = 'adminToken';
const TOKEN_EXPIRY_KEY = 'tokenExpiry';
const ADMIN_INFO_KEY = 'adminInfo';

const TokenManager = {
  storeToken(token, adminInfo, expireDays = 7) {
    try {
      if (!token || typeof token !== 'string') {
        console.error('Token不能为空');
        return false;
      }

      const expireTime = Date.now() + expireDays * 24 * 60 * 60 * 1000;

      wx.setStorageSync(TOKEN_KEY, token);
      wx.setStorageSync(TOKEN_EXPIRY_KEY, expireTime);

      if (adminInfo) {
        wx.setStorageSync(ADMIN_INFO_KEY, JSON.stringify(adminInfo));
      }

      return true;
    } catch (error) {
      console.error('存储Token失败', error);
      return false;
    }
  },

  getToken() {
    try {
      const token = wx.getStorageSync(TOKEN_KEY);
      const expiry = wx.getStorageSync(TOKEN_EXPIRY_KEY);

      if (!token) {
        return null;
      }

      if (expiry && Date.now() > expiry) {
        this.removeToken();
        return null;
      }

      return token;
    } catch (error) {
      console.error('获取Token失败', error);
      return null;
    }
  },

  validateToken() {
    try {
      const token = this.getToken();
      if (!token) {
        return false;
      }

      const expiry = wx.getStorageSync(TOKEN_EXPIRY_KEY);
      if (!expiry || Date.now() > expiry) {
        this.removeToken();
        return false;
      }

      return true;
    } catch (error) {
      console.error('验证Token失败', error);
      return false;
    }
  },

  removeToken() {
    try {
      wx.removeStorageSync(TOKEN_KEY);
      wx.removeStorageSync(TOKEN_EXPIRY_KEY);
      wx.removeStorageSync(ADMIN_INFO_KEY);
      return true;
    } catch (error) {
      console.error('删除Token失败', error);
      return false;
    }
  },

  getAdminInfo() {
    try {
      if (!this.validateToken()) {
        return null;
      }
      const adminInfoStr = wx.getStorageSync(ADMIN_INFO_KEY);
      return adminInfoStr ? JSON.parse(adminInfoStr) : null;
    } catch (error) {
      console.error('获取管理员信息失败', error);
      return null;
    }
  },

  updateAdminInfo(adminInfo) {
    try {
      if (!this.validateToken()) {
        return false;
      }

      const currentInfo = this.getAdminInfo() || {};
      const updatedInfo = { ...currentInfo, ...adminInfo };
      wx.setStorageSync(ADMIN_INFO_KEY, JSON.stringify(updatedInfo));
      return true;
    } catch (error) {
      console.error('更新管理员信息失败', error);
      return false;
    }
  },

  getTokenExpiry() {
    try {
      return wx.getStorageSync(TOKEN_EXPIRY_KEY) || null;
    } catch (error) {
      console.error('获取Token过期时间失败', error);
      return null;
    }
  },

  extendTokenExpiry(days = 7) {
    try {
      if (!this.validateToken()) {
        return false;
      }

      const newExpiry = Date.now() + days * 24 * 60 * 60 * 1000;
      wx.setStorageSync(TOKEN_EXPIRY_KEY, newExpiry);
      return true;
    } catch (error) {
      console.error('延长Token有效期失败', error);
      return false;
    }
  },

  isLoggedIn() {
    return this.validateToken();
  },

  clearAll() {
    return this.removeToken();
  }
};

module.exports = TokenManager;