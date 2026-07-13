// pages/familyIndex/familyIndex.js
Page({
  data: {
    elderInfo: null,
    healthData: {
      bloodPressure: '',
      bloodSugar: ''
    },
    emergencyAlerts: [],
    isLoading: true,
    refreshInterval: null,
    // 缓存数据，减少重复请求
    cachedData: {
      healthData: null,
      emergencies: null,
      lastUpdated: 0
    },
    // 动画状态
    animations: {
      healthCard: false,
      emergencyCard: false,
      actionCards: false
    }
  },

  onLoad() {
    this.checkLoginStatus();
    this.initAnimations();
  },

  onShow() {
    const app = getApp();
    // 只有家属角色才能执行家属相关操作
    if (app.globalData.userInfo && app.globalData.userInfo.role === 'family') {
      if (this.data.elderInfo) {
        this.loadElderData();
      }
      
      // 启动自动刷新机制，每30秒检查一次新的紧急求助记录
      this.startAutoRefresh();
    } else {
      // 清除自动刷新定时器
      this.stopAutoRefresh();
    }
  },

  onUnload() {
    // 清除自动刷新定时器
    this.stopAutoRefresh();
  },

  // 初始化动画
  initAnimations() {
    // 延迟启动动画，提升用户体验
    setTimeout(() => {
      this.setData({
        'animations.healthCard': true,
        'animations.emergencyCard': true,
        'animations.actionCards': true
      });
    }, 100);
  },

  // 启动自动刷新
  startAutoRefresh() {
    // 先清除之前的定时器
    this.stopAutoRefresh();
    
    // 设置新的定时器，每30秒刷新一次
    this.setData({
      refreshInterval: setInterval(() => {
        this.refreshData();
      }, 30000)
    });
  },

  // 停止自动刷新
  stopAutoRefresh() {
    if (this.data.refreshInterval) {
      clearInterval(this.data.refreshInterval);
      this.setData({ refreshInterval: null });
    }
  },

  // 检查登录状态
  checkLoginStatus() {
    const app = getApp();
    if (!app.globalData.userInfo) {
      // 未登录，跳转到登录页面
      wx.showToast({ title: '请先登录', icon: 'none' });
      setTimeout(() => {
        wx.redirectTo({
          url: '../familyLogin/familyLogin'
        });
      }, 1000);
      return;
    }
    
    if (app.globalData.userInfo.role !== 'family') {
      // 不是家属角色，跳转到登录页面
      wx.showToast({ title: '权限不足，请使用家属账号登录', icon: 'none' });
      setTimeout(() => {
        wx.redirectTo({
          url: '../familyLogin/familyLogin'
        });
      }, 1000);
      return;
    }

    if (!app.globalData.userInfo.linkedElder) {
      // 未绑定老人，跳转到绑定页面
      wx.redirectTo({
        url: '../familyLogin/familyLogin'
      });
      return;
    }

    // 已登录且已绑定老人，加载老人信息
    this.loadElderInfo();
  },

  // 加载老人信息
  loadElderInfo() {
    const app = getApp();
    const userId = app.globalData.userInfo ? app.globalData.userInfo._id : null;
    
    console.log('加载老人信息，userId:', userId);
    console.log('当前用户信息:', app.globalData.userInfo);
    
    wx.cloud.callFunction({
      name: 'bindElder',
      data: {
        action: 'getLinkedElder',
        userId: userId
      },
      success: res => {
        console.log('获取老人信息结果:', res);
        if (res.result.success) {
          console.log('老人信息:', res.result.elderInfo);
          this.setData({
            elderInfo: res.result.elderInfo
          });
          // 加载老人数据
          this.loadElderData();
        } else {
          console.log('获取老人信息失败:', res.result.message);
          wx.showToast({ title: '获取老人信息失败', icon: 'none' });
          this.setData({ isLoading: false });
        }
      },
      fail: err => {
        console.error('获取老人信息失败', err);
        wx.showToast({ title: '获取老人信息失败', icon: 'none' });
        this.setData({ isLoading: false });
      }
    });
  },

  // 加载老人相关数据
  loadElderData() {
    this.setData({ isLoading: true });
    
    // 清除缓存，强制获取新数据
    this.setData({
      'cachedData.lastUpdated': 0
    });
    
    // 并行加载数据
    Promise.all([
      this.getHealthData(),
      this.getEmergencyAlerts()
    ]).then(() => {
      this.setData({ isLoading: false });
      // 更新缓存时间
      this.setData({
        'cachedData.lastUpdated': Date.now()
      });
    }).catch(err => {
      console.error('加载数据失败', err);
      this.setData({ isLoading: false });
      // 即使加载失败，也使用缓存数据
      if (this.data.cachedData.lastUpdated > 0) {
        this.setData({
          healthData: this.data.cachedData.healthData || { bloodPressure: '', bloodSugar: '' },
          emergencyAlerts: this.data.cachedData.emergencies || []
        });
      }
    });
  },

  // 刷新数据（用于自动刷新）
  refreshData() {
    // 刷新所有数据，包括健康数据
    Promise.all([
      this.getHealthData(),
      this.getEmergencyAlerts()
    ]).then(() => {
      console.log('数据刷新成功');
      // 更新缓存时间
      this.setData({
        'cachedData.lastUpdated': Date.now()
      });
    }).catch(err => {
      console.error('数据刷新失败', err);
    });
  },

  // 获取老人健康数据
  getHealthData() {
    return new Promise((resolve, reject) => {
      if (!this.data.elderInfo) {
        console.log('获取健康数据失败：老人信息不存在');
        resolve();
        return;
      }
      
      console.log('获取健康数据，elderId:', this.data.elderInfo._id);
      console.log('老人信息完整数据:', this.data.elderInfo);
      
      wx.cloud.callFunction({
        name: 'getHealthRecords',
        data: {
          elderId: this.data.elderInfo._id
        },
        success: res => {
          if (res.result && res.result.success && res.result.records.length > 0) {
            // 使用最新的健康记录
            const latestRecord = res.result.records[0];
            const healthData = {
              bloodPressure: latestRecord.bloodPressure || '',
              bloodSugar: latestRecord.bloodSugar || ''
            };
            this.setData({ healthData });
            // 更新缓存
            this.setData({ 'cachedData.healthData': healthData });
          } else {
            // 即使没有数据，也更新健康数据为默认值，确保页面显示正确
            this.setData({ 
              healthData: { bloodPressure: '', bloodSugar: '' },
              'cachedData.healthData': { bloodPressure: '', bloodSugar: '' }
            });
          }
          resolve();
        },
        fail: err => {
          console.error('获取健康数据失败', err);
          reject(err);
        }
      });
    });
  },

  // 获取紧急求助记录
  getEmergencyAlerts() {
    return new Promise((resolve, reject) => {
      const app = getApp();
      const userId = app.globalData.userInfo?._id;
      
      if (!userId) {
        resolve();
        return;
      }
      
      wx.cloud.callFunction({
        name: 'getEmergencyAlerts',
        data: { userId: userId },
        success: res => {
          let alerts = [];
          if (res.result && res.result.success) {
            alerts = res.result.alerts;
          }
          this.setData({ emergencyAlerts: alerts });
          // 更新缓存
          this.setData({ 'cachedData.emergencies': alerts });
          resolve();
        },
        fail: err => {
          console.error('获取紧急求助记录失败:', err);
          this.setData({ emergencyAlerts: [] });
          reject(err);
        }
      });
    });
  },

  // 跳转到健康数据详情
  gotoHealthDetail() {
    wx.navigateTo({
      url: '../familyHealth/familyHealth'
    });
  },

  // 跳转到服务预约
  gotoServiceBooking() {
    wx.navigateTo({
      url: '../familyService/familyService'
    });
  },

  // 跳转到个人中心
  gotoProfile() {
    wx.navigateTo({
      url: '../familyProfile/familyProfile'
    });
  },

  // 跳转到首页
  gotoHome() {
    wx.reLaunch({
      url: '../../index/index'
    });
  },

  // 处理紧急求助
  processEmergency(e) {
    const emergencyId = e.currentTarget.dataset.id;

    wx.cloud.callFunction({
      name: 'processEmergency',
      data: {
        emergencyId: emergencyId,
        status: 'resolved' // 标记为已处理
      },
      success: res => {
        if (res.result && res.result.success) {
          wx.showToast({ title: '处理成功', icon: 'success' });
          // 重新加载紧急求助记录
          this.getEmergencyAlerts();
        } else {
          wx.showToast({ title: '处理失败', icon: 'none' });
        }
      },
      fail: err => {
        console.error('处理紧急求助失败:', err);
        wx.showToast({ title: '处理失败', icon: 'none' });
      }
    });
  },

  // 查看老人位置
  viewElderLocation(e) {
    const emergency = this.data.emergencyAlerts.find(item => item.id === e.currentTarget.dataset.id);
    if (emergency && emergency.location) {
      wx.openLocation({
        latitude: emergency.location.latitude,
        longitude: emergency.location.longitude,
        name: '老人位置',
        address: emergency.locationDesc || '未知位置',
        scale: 18
      });
    } else {
      wx.showToast({ title: '无位置信息', icon: 'none' });
    }
  },

  // 下拉刷新处理
  onPullDownRefresh() {
    this.loadElderData();
    // 停止下拉刷新动画
    setTimeout(() => {
      wx.stopPullDownRefresh();
    }, 1000);
  }
});