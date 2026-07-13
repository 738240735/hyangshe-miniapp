// 管理员主页
Page({
  data: {
    activeTab: 'dashboard',
    adminInfo: null,
    dashboardData: {
      totalUsers: 0,
      todayOrders: 0,
      monthEmergencies: 0,
      pendingItems: 0,
      latestEmergencies: [],
      latestOrders: []
    },
    loading: false,
    refreshInterval: null,
    cachedData: {
      dashboardData: null,
      lastUpdated: 0
    },
    animations: {
      stats: false,
      emergencies: false,
      orders: false
    }
  },

  // 页面加载
  onLoad() {
    // 隐藏全局tabBar
    wx.hideTabBar();
    this.checkLoginStatus();
  },

  // 初始化动画
  initAnimations() {
    setTimeout(() => {
      this.setData({ 
        'animations.stats': true
      });
      
      setTimeout(() => {
        this.setData({ 
          'animations.emergencies': true
        });
        
        setTimeout(() => {
          this.setData({ 
            'animations.orders': true
          });
        }, 300);
      }, 300);
    }, 100);
  },

  // 启动实时刷新
  startRealTimeRefresh() {
    // 每30秒刷新一次数据
    this.data.refreshInterval = setInterval(() => {
      this.fetchDashboardData();
    }, 30000);
  },

  // 页面卸载时清除定时器
  onUnload() {
    if (this.data.refreshInterval) {
      clearInterval(this.data.refreshInterval);
    }
  },

  // 检查登录状态
  checkLoginStatus() {
    const token = wx.getStorageSync('adminToken');
    const adminInfoStr = wx.getStorageSync('adminInfo');
    
    if (!token || !adminInfoStr) {
      // 未登录，跳转到登录页
      wx.redirectTo({
        url: '../login/login'
      });
      return false;
    }
    
    // 已登录，解析管理员信息
    try {
      const adminInfo = JSON.parse(adminInfoStr);
      console.log('管理员信息:', adminInfo);
      console.log('管理员权限:', adminInfo.permissions);
      console.log('管理员角色类型:', adminInfo.role_type);
      
      // 如果没有permissions字段，根据role_type添加默认权限
      if (!adminInfo.permissions || adminInfo.permissions.length === 0) {
        switch (adminInfo.role_type) {
          case 0: // 超级管理员
            adminInfo.permissions = ['dashboard', 'orders', 'emergencies', 'help', 'users', 'content', 'sub-admins', 'health'];
            break;
          case 1: // 商家总管
            adminInfo.permissions = ['dashboard', 'orders'];
            break;
          case 2: // 运营客服
            adminInfo.permissions = ['dashboard', 'content'];
            break;
          case 3: // 护理主管
            adminInfo.permissions = ['dashboard', 'users', 'health'];
            break;
          case 4: // 工作人员
            adminInfo.permissions = ['dashboard', 'emergencies', 'help'];
            break;
          default:
            adminInfo.permissions = ['dashboard'];
        }
        console.log('为角色类型', adminInfo.role_type, '添加权限:', adminInfo.permissions);
        // 保存更新后的adminInfo到localStorage
        wx.setStorageSync('adminInfo', JSON.stringify(adminInfo));
      }
      
      this.setData({
        adminInfo: adminInfo
      });
      // 初始化动画
      this.initAnimations();
      // 获取仪表盘数据
      this.fetchDashboardData();
      // 启动实时刷新
      this.startRealTimeRefresh();
      return true;
    } catch (error) {
      console.error('解析管理员信息失败:', error);
      // 解析失败，跳转到登录页
      wx.redirectTo({
        url: '../login/login'
      });
      return false;
    }
  },

  // 获取仪表盘数据
  fetchDashboardData() {
    // 检查缓存数据
    const now = Date.now();
    const cacheTime = 1 * 60 * 1000; // 缓存时间：1分钟
    
    if (this.data.cachedData.dashboardData && this.data.cachedData.lastUpdated > now - cacheTime) {
      this.setData({
        dashboardData: this.data.cachedData.dashboardData,
        loading: false
      });
      return;
    }
    
    this.setData({ loading: true });
    
    // 调用getDashboardData云函数获取数据
    wx.cloud.callFunction({
      name: 'getDashboardData',
      data: {}
    }).then(res => {
      console.log('仪表盘数据:', res);
      
      this.setData({ loading: false });
      
      if (res.result.success) {
        const dashboardData = res.result.data || this.data.dashboardData;
        this.setData({
          dashboardData: dashboardData
        });
        
        // 更新缓存
        this.setData({
          'cachedData.dashboardData': dashboardData,
          'cachedData.lastUpdated': now
        });
      } else {
        wx.showToast({
          title: '获取数据失败',
          icon: 'none'
        });
      }
    }).catch(err => {
      console.error('获取仪表盘数据失败:', err);
      this.setData({ loading: false });
      
      // 使用模拟数据
      const mockData = {
        totalUsers: 1234,
        todayOrders: 23,
        monthEmergencies: 15,
        pendingItems: 8,
        latestEmergencies: [
          {
            userName: '张爷爷',
            timestamp: '2026-02-12 10:30',
            status: 'triggered'
          },
          {
            userName: '李奶奶',
            timestamp: '2026-02-12 09:15',
            status: 'responded'
          }
        ],
        latestOrders: [
          {
            userName: '王爷爷',
            serviceType: '家政服务',
            status: 'pending'
          }
        ]
      };
      
      this.setData({
        dashboardData: mockData
      });
    });
  },

  // 处理导航栏切换
  handleTabChange(e) {
    const tab = e.detail.tab;
    this.setData({ activeTab: tab });
  },


  // 个人中心
  onProfile() {
    wx.navigateTo({
      url: '../admin-profile/admin-profile'
    });
  },

  // 修改密码
  onChangePassword() {
    wx.navigateTo({
      url: '../admin-change-password/admin-change-password'
    });
  },

  // 退出登录
  onLogout() {
    wx.showModal({
      title: '退出登录',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          // 清除登录状态
          wx.removeStorageSync('adminToken');
          wx.removeStorageSync('adminInfo');
          
          // 跳转到登录页
          wx.redirectTo({
            url: '../login/login'
          });
        }
      }
    });
  },

  // 格式化时间
  formatTime(timestamp) {
    if (!timestamp) return '未知';
    const date = new Date(timestamp);
    return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  },

  // 下拉刷新处理
  onPullDownRefresh() {
    this.fetchDashboardData();
    // 停止下拉刷新动画
    setTimeout(() => {
      wx.stopPullDownRefresh();
    }, 1000);
  }
});