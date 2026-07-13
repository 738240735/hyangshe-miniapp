// 管理员登录页面
const TokenManager = require('../utils/tokenManager.js');

Page({
  data: {
    username: '',
    password: '',
    loading: false
  },

  // 用户名输入处理
  onUsernameInput(e) {
    this.setData({
      username: e.detail.value
    });
  },

  // 密码输入处理
  onPasswordInput(e) {
    this.setData({
      password: e.detail.value
    });
  },

  // 登录按钮点击事件
  onLogin() {
    const { username, password } = this.data;

    // 表单验证
    if (!username) {
      wx.showToast({
        title: '请输入用户名',
        icon: 'none'
      });
      return;
    }

    if (!password) {
      wx.showToast({
        title: '请输入密码',
        icon: 'none'
      });
      return;
    }

    // 显示加载状态
    this.setData({
      loading: true
    });

    // 调用adminLogin云函数进行登录验证
    wx.cloud.callFunction({
      name: 'adminLogin',
      data: {
        username: username,
        password: password,
        clientIP: '',
        userAgent: wx.getSystemInfoSync().platform
      }
    }).then(res => {
      console.log('登录响应:', res);
      
      this.setData({
        loading: false
      });

      if (res.result.success) {
        // 登录成功，保存登录状态
        console.log('登录成功，管理员信息:', res.result.data.admin);
        console.log('管理员权限:', res.result.data.admin.permissions);
        // 使用TokenManager存储token和管理员信息
        TokenManager.storeToken(res.result.data.token, res.result.data.admin);

        // 显示登录成功提示
        wx.showToast({
          title: '登录成功',
          icon: 'success',
          duration: 1500
        });

        // 跳转到管理员主页
        setTimeout(() => {
          // 使用云函数返回的redirectPath
          if (res.result.data.redirectPath) {
            wx.redirectTo({
              url: res.result.data.redirectPath
            });
          } else {
            // 默认跳转到dashboard
            wx.redirectTo({
              url: '../dashboard/dashboard'
            });
          }
        }, 1500);
      } else {
        // 登录失败，显示错误信息
        wx.showToast({
          title: res.result.message || '登录失败',
          icon: 'none',
          duration: 2000
        });
      }
    }).catch(err => {
      console.error('登录失败:', err);
      
      this.setData({
        loading: false
      });

      wx.showToast({
        title: '登录失败，请稍后重试',
        icon: 'none',
        duration: 2000
      });
    });
  },

  // 页面加载时检查登录状态
  onLoad() {
    // 延迟检查登录状态，避免阻塞页面渲染
    setTimeout(() => {
      if (TokenManager.validateToken()) {
        // 已登录，跳转到主页
        wx.redirectTo({
          url: '../dashboard/dashboard'
        });
      }
    }, 50);
  },

  // 页面显示时检查登录状态
  onShow() {
    // 延迟检查登录状态，避免阻塞页面渲染
    setTimeout(() => {
      if (TokenManager.validateToken()) {
        // 已登录，跳转到主页
        wx.redirectTo({
          url: '../dashboard/dashboard'
        });
      }
    }, 50);
  },

  // 跳转到首页
  goToHome() {
    wx.reLaunch({
      url: '../../index/index'
    });
  }
});