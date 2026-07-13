// pages/index/index.js
const CacheManager = require('../../utils/cache.js');
const ImageLoader = require('../../utils/imageLoader.js');

Page({
  data: {
    userInfo: null,
    greeting: '',
    currentTime: '',
    healthData: {
      bloodPressure: '',
      bloodSugar: ''
    },
    medications: [],
    sosPressed: false,
    sosStatus: 'idle', // idle, sending, success, failed
    fontSize: 'medium',
    isLoading: false,
    refreshInterval: null,
    animations: {
      greeting: false,
      health: false,
      medications: false,
      services: false
    },
    // 防误触相关
    longPressTimer: null,
    longPressActive: false,
    longPressDuration: 2000, // 长按2秒触发
    pressStartTime: 0
  },
  onLoad() {
    const app = getApp();
    
    // 先设置基本数据，确保页面快速显示
    const hour = new Date().getHours();
    let greeting = '';
    if (hour < 12) {
      greeting = '早上好';
    } else if (hour < 18) {
      greeting = '下午好';
    } else {
      greeting = '晚上好';
    }
    
    const now = new Date();
    const options = {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    };
    const currentTime = now.toLocaleDateString('zh-CN', options);
    
    // 快速设置基本数据
    this.setData({
      greeting: greeting,
      currentTime: currentTime,
      fontSize: app.globalData.fontSize || 'medium',
      medications: [],
      healthData: {
        bloodPressure: '',
        bloodSugar: ''
      }
    });
    
    // 初始化动画
    this.initAnimations();
    
    // 延迟获取用户信息和数据，避免阻塞页面渲染
    setTimeout(() => {
      this.getUserInfo();
      // 启动实时刷新
      this.startRealTimeRefresh();
    }, 100);
  },

  // 初始化动画
  initAnimations() {
    setTimeout(() => {
      this.setData({ 
        'animations.greeting': true
      });
      
      setTimeout(() => {
        this.setData({ 
          'animations.health': true
        });
        
        setTimeout(() => {
          this.setData({ 
            'animations.medications': true
          });
          
          setTimeout(() => {
            this.setData({ 
              'animations.services': true
            });
          }, 200);
        }, 200);
      }, 200);
    }, 100);
  },

  // 启动实时刷新
  startRealTimeRefresh() {
    // 每30秒刷新一次数据
    this.data.refreshInterval = setInterval(() => {
      this.refreshData();
    }, 30000);
  },

  // 刷新数据
  refreshData() {
    if (this.data.userInfo) {
      this.getHealthData();
      this.getMedications();
      this.getActivities();
    }
  },

  // 页面卸载时清除定时器
  onUnload() {
    if (this.data.refreshInterval) {
      clearInterval(this.data.refreshInterval);
    }
  },

  // 设置默认健康数据
  setDefaultHealthData() {
    this.setData({ 
      healthData: {
        bloodPressure: '',
        bloodSugar: ''
      }
    });
  },

  // 发送求助
  sendSOSRequest(userInfo, location) {
    wx.cloud.callFunction({
      name: 'sendSOS',
      data: { userInfo, location }
    }).then(res => {
      console.log('求助发送结果:', res);
      if (res.result && res.result.success) {
        this.setData({ sosStatus: 'success' });
        wx.showToast({
          title: '求助已发送',
          icon: 'success',
          duration: 3000
        });
        
        // 显示更详细的成功信息
        if (res.result.familyNotified) {
          setTimeout(() => {
            wx.showToast({
              title: '家属已收到通知',
              icon: 'none',
              duration: 2000
            });
          }, 3000);
        }
      } else {
        this.setData({ sosStatus: 'failed' });
        wx.showToast({
          title: '求助发送失败',
          icon: 'none',
          duration: 2000
        });
      }
    }).catch((err) => {
      console.error('求助发送失败:', err);
      this.setData({ sosStatus: 'failed' });
      wx.showToast({
        title: '求助发送失败，请检查网络连接',
        icon: 'none',
        duration: 2000
      });
    }).finally(() => {
      wx.hideLoading();
      setTimeout(() => {
        this.setData({ 
          sosPressed: false,
          sosStatus: 'idle'
        });
      }, 3000);
    });
  },

  getUserInfo() {
    const app = getApp();
    if (app.globalData.userInfo) {
      // 检查用户角色是否为老人
      if (app.globalData.userInfo.role !== 'elder') {
        wx.showToast({ title: '权限不足，请使用老人账号登录', icon: 'none' });
        setTimeout(() => {
          wx.redirectTo({
            url: '/pages/auth/auth'
          });
        }, 1000);
        return;
      }
      this.setData({ userInfo: app.globalData.userInfo });
      // 用户已登录，获取相关数据
      this.getHealthData();
      this.getMedications();
      this.getActivities();
    } else {
      // 用户未登录，设置默认空数据
      this.setDefaultHealthData();
      this.setData({ medications: [], activities: [] });
    }
  },

  getHealthData() {
    const app = getApp();
    if (!app.globalData.userInfo) {
      this.setDefaultHealthData();
      return;
    }
    
    // 检查缓存数据
    const cachedHealthData = CacheManager.get('healthData');
    if (cachedHealthData) {
      this.setData({ 
        healthData: cachedHealthData
      });
      return;
    }
    
    wx.cloud.callFunction({
      name: 'getHealthRecords',
      data: {}
    }).then(res => {
      if (res.result && res.result.success && res.result.records.length > 0) {
        // 使用最新的健康记录
        const latestRecord = res.result.records[0];
        const healthData = {
          bloodPressure: latestRecord.bloodPressure || '',
          bloodSugar: latestRecord.bloodSugar || ''
        };
        this.setData({ 
          healthData: healthData
        });
        
        // 更新缓存，5分钟过期
        CacheManager.set('healthData', healthData, 5 * 60);
      } else {
        this.setDefaultHealthData();
      }
    }).catch(() => {
      this.setDefaultHealthData();
    });
  },

  getMedications() {
    const app = getApp();
    if (!app.globalData.userInfo) {
      this.setData({ medications: [] });
      return;
    }
    
    // 检查缓存数据
    const cachedMedications = CacheManager.get('medications');
    if (cachedMedications) {
      this.setData({ 
        medications: cachedMedications
      });
      return;
    }
    
    wx.cloud.callFunction({
      name: 'getMedications',
      data: {}
    }).then(res => {
      if (res.result && res.result.success) {
        this.setData({ medications: res.result.medications });
        
        // 更新缓存，5分钟过期
        CacheManager.set('medications', res.result.medications, 5 * 60);
      } else {
        this.setData({ medications: [] });
      }
    }).catch(() => {
      this.setData({ medications: [] });
    });
  },

  // 长按开始事件
  handleSOSLongPressStart() {
    if (this.data.sosStatus === 'sending') {
      return;
    }
    
    this.setData({ 
      pressStartTime: Date.now(),
      longPressActive: false
    });
    
    // 显示长按提示
    wx.showToast({
      title: '长按2秒触发求助',
      icon: 'none',
      duration: 2000
    });
    
    // 设置定时器，2秒后激活
    this.data.longPressTimer = setTimeout(() => {
      this.setData({ longPressActive: true });
      wx.showToast({
        title: '已激活，松开发送求助',
        icon: 'success',
        duration: 1000
      });
    }, this.data.longPressDuration);
  },
  
  // 长按结束事件
  handleSOSLongPressEnd() {
    // 清除定时器
    if (this.data.longPressTimer) {
      clearTimeout(this.data.longPressTimer);
      this.data.longPressTimer = null;
    }
    
    // 只有长按激活后才触发求助
    if (this.data.longPressActive) {
      this.confirmSOS();
    }
    
    // 重置状态
    this.setData({ 
      longPressActive: false,
      pressStartTime: 0
    });
  },
  
  // 触摸取消事件
  handleSOSTouchCancel() {
    // 清除定时器
    if (this.data.longPressTimer) {
      clearTimeout(this.data.longPressTimer);
      this.data.longPressTimer = null;
    }
    
    // 重置状态
    this.setData({ 
      longPressActive: false,
      pressStartTime: 0
    });
  },
  
  // 确认发送求助
  confirmSOS() {
    const app = getApp();
    if (!app.globalData.userInfo) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      return;
    }
    
    // 防止重复触发
    if (this.data.sosStatus === 'sending') {
      wx.showToast({ title: '求助正在发送中...', icon: 'none' });
      return;
    }
    
    this.setData({ 
      sosPressed: true,
      sosStatus: 'sending'
    });
    
    const userInfo = app.globalData.userInfo;
    
    // 显示加载提示
    wx.showLoading({ title: '正在发送求助...' });
    
    // 先获取当前位置
    wx.getLocation({
      type: 'wgs84',
      success: (res) => {
        const location = {
          latitude: res.latitude,
          longitude: res.longitude
        };
        this.sendSOSRequest(userInfo, location);
      },
      fail: (err) => {
        console.error('位置获取失败:', err);
        // 位置获取失败也继续发送求助
        this.sendSOSRequest(userInfo, null);
      }
    });
  },
  
  // 紧急求助功能（保留原函数名，以便兼容）
  handleSOS() {
    // 显示提示，引导用户长按
    wx.showToast({
      title: '请长按2秒触发求助',
      icon: 'none',
      duration: 2000
    });
  },

  // 跳转到生活服务
  gotoLifeService() {
    wx.switchTab({
      url: '/pages/services/lifeService/lifeService'
    });
  },

  // 跳转到健康管理
  gotoHealthManagement() {
    wx.switchTab({
      url: '/pages/services/healthManagement/healthManagement'
    });
  },

  // 跳转到社区互动
  gotoCommunity() {
    wx.switchTab({
      url: '/pages/services/community/community'
    });
  },

  // 跳转到个人中心
  gotoProfile() {
    wx.switchTab({
      url: '/pages/profile/profile'
    });
  },

  

  // 页面显示时更新字体大小设置和 tabBar 选中状态
  onShow() {
    const app = getApp();
    this.setData({
      fontSize: app.globalData.fontSize || 'medium'
    });
    
    // 验证用户角色，确保只有老人角色能访问老人端首页
    if (app.globalData.userInfo && app.globalData.userInfo.role !== 'elder') {
      wx.showToast({ title: '权限不足，请使用老人账号登录', icon: 'none' });
      setTimeout(() => {
        wx.redirectTo({
          url: '/pages/auth/auth'
        });
      }, 1000);
      return;
    }
    
    // 更新 tabBar 选中状态
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 0
      });
    }
  },

  // 下拉刷新处理
  onPullDownRefresh() {
    this.refreshData();
    // 停止下拉刷新动画
    setTimeout(() => {
      wx.stopPullDownRefresh();
    }, 1000);
  }
})