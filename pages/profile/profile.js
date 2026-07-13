

Page({
  data: {
    userInfo: null,
    fontSize: 'medium',
    bindingCode: '',
    isLoading: false,
    refreshInterval: null,
    cachedData: {
      userInfo: null,
      lastUpdated: 0
    },
    animations: {
      userInfo: false,
      settings: false,
      binding: false
    },
    showAdminEntry: false,
    adminType: null,
    adminToken: null
  },

  onLoad() {
    const app = getApp();
    
    // 初始化动画
    this.initAnimations();
    this.setData({
      fontSize: app.globalData.fontSize || 'medium',
      adminToken: wx.getStorageSync('adminToken')
    });
    
    // 如果已登录，加载用户信息
    if (app.globalData.userInfo) {
      this.getUserInfo();
      this.setDefaultNickname();
      // 启动实时刷新
      this.startRealTimeRefresh();
      // 检测是否为管理员
      this.checkAdminWhitelist();
    }
  },

  // 导航到设置页面
  navigateToSettings() {
    const app = getApp();
    if (!app.globalData.userInfo) {
      // 未登录，跳转到登录页面
      wx.redirectTo({
        url: '/pages/auth/auth'
      });
    } else {
      // 已登录，跳转到设置页面
      wx.navigateTo({
        url: '/pages/settings/settings'
      });
    }
  },

  // 初始化动画
  initAnimations() {
    setTimeout(() => {
      this.setData({ 
        'animations.userInfo': true
      });
      
      setTimeout(() => {
        this.setData({ 
          'animations.settings': true
        });
        
        setTimeout(() => {
          this.setData({ 
            'animations.binding': true
          });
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
    this.getUserInfo();
  },

  // 页面卸载时清除定时器
  onUnload() {
    if (this.data.refreshInterval) {
      clearInterval(this.data.refreshInterval);
    }
  },

  onShow() {
    const app = getApp();
    
    this.setData({
      fontSize: app.globalData.fontSize || 'medium',
      adminToken: wx.getStorageSync('adminToken')
    });
    
    // 如果已登录，检测是否为管理员
    if (app.globalData.userInfo) {
      this.checkAdminWhitelist();
    }
    
    // 更新 tabBar 选中状态
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 4
      });
    }
  },



  getUserInfo() {
    this.fetchUserInfoFromCloud();
  },

  fetchUserInfoFromCloud() {
    // 检查缓存数据
    const now = Date.now();
    const cacheTime = 5 * 60 * 1000; // 缓存时间：5分钟
    
    if (this.data.cachedData.userInfo && this.data.cachedData.lastUpdated > now - cacheTime) {
      this.setData({
        userInfo: this.data.cachedData.userInfo
      });
      return;
    }
    
    wx.cloud.callFunction({
      name: 'getUserInfo',
      data: {}
    }).then(res => {
      if (res.result && res.result.success) {
        this.setData({
          userInfo: res.result.userInfo
        });
        
        // 更新缓存
        this.setData({
          'cachedData.userInfo': res.result.userInfo,
          'cachedData.lastUpdated': now
        });
        
        const app = getApp();
        app.globalData.userInfo = res.result.userInfo;
      }
    }).catch(() => {
    });
  },

  setFontSize(e) {
    const fontSize = e.currentTarget.dataset.size;
    this.updateFontSize(fontSize);
  },

  onFontSizeChange(e) {
    const value = e.detail.value;
    let fontSize;
    switch (value) {
      case 1:
        fontSize = 'small';
        break;
      case 2:
        fontSize = 'medium';
        break;
      case 3:
        fontSize = 'large';
        break;
    }
    this.updateFontSize(fontSize);
  },

  updateFontSize(fontSize) {
    const app = getApp();
    app.globalData.fontSize = fontSize;
    this.setData({ fontSize });
    
    let title;
    switch (fontSize) {
      case 'small':
        title = '已设置为小字体';
        break;
      case 'medium':
        title = '已设置为中字体';
        break;
      case 'large':
        title = '已设置为大字体';
        break;
    }
    
    wx.showToast({
      title: title,
      icon: 'success'
    });
  },

  generateBindingCode() {
    const app = getApp();
    if (!app.globalData.userInfo) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      setTimeout(() => {
        wx.redirectTo({ url: '/pages/auth/auth' });
      }, 1000);
      return;
    }
    
    wx.showLoading({ title: '生成邀请码中...' });
    const userId = app.globalData.userInfo._id;
    
    wx.cloud.callFunction({
      name: 'bindElder',
      data: {
        action: 'getBindingCode',
        userId: userId
      }
    }).then(res => {
      wx.hideLoading();
      if (res.result && res.result.success) {
        this.setData({
          bindingCode: res.result.bindingCode
        });
        wx.showToast({ title: '邀请码生成成功', icon: 'success' });
      } else {
        wx.showToast({ 
          title: res.result.message || '生成邀请码失败', 
          icon: 'none',
          duration: 3000
        });
      }
    }).catch(() => {
      wx.hideLoading();
      wx.showToast({ title: '生成邀请码失败', icon: 'none' });
    });
  },

  copyBindingCode() {
    const { bindingCode } = this.data;
    if (bindingCode) {
      wx.setClipboardData({
        data: bindingCode
      }).then(() => {
        wx.showToast({ title: '邀请码已复制到剪贴板', icon: 'success' });
      }).catch(() => {
        wx.showToast({ title: '复制失败，请手动复制', icon: 'none' });
      });
    }
  },

  setDefaultNickname() {
    const app = getApp();
    const userInfo = app.globalData.userInfo;
    if (userInfo && userInfo.phone) {
      const phoneLast4 = userInfo.phone.substring(userInfo.phone.length - 4);
      const defaultNickname = userInfo.role === 'elder' ? `老人${phoneLast4}` : `家属${phoneLast4}`;
      
      if (userInfo.nickname !== defaultNickname) {
        wx.cloud.callFunction({
          name: 'updateUserInfo',
          data: {
            nickname: defaultNickname
          }
        }).then(res => {
          if (res.result && res.result.success) {
            this.setData({
              'userInfo.nickname': defaultNickname
            });
            app.globalData.userInfo.nickname = defaultNickname;
            wx.showToast({ title: '昵称已更新', icon: 'success' });
          }
        });
      }
    }
  },

  // 退出登录
  logout() {
    console.log('=== logout function called ===');
    
    // 直接显示退出登录成功提示
    wx.showToast({
      title: '退出登录成功',
      icon: 'success',
      duration: 1500,
      success: () => {
        console.log('Toast shown successfully');
        
        // 清空全局用户信息
        const app = getApp();
        app.globalData.userInfo = null;
        app.globalData.openid = null;
        console.log('Global data cleared');
        
        // 清除本地存储
        try {
          wx.clearStorageSync();
          console.log('Storage cleared successfully');
        } catch (error) {
          console.error('清除存储失败', error);
        }
        
        // 跳转到登录页面
        setTimeout(() => {
          console.log('Redirecting to login page');
          wx.redirectTo({
            url: '/pages/auth/auth'
          });
        }, 1500);
      },
      fail: (error) => {
        console.error('Toast failed:', error);
      }
    });
  },

  changePassword() {
    const app = getApp();
    if (!app.globalData.userInfo) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      setTimeout(() => {
        wx.redirectTo({ url: '/pages/auth/auth' });
      }, 1000);
      return;
    }
    
    wx.navigateTo({
      url: '/pages/auth/auth?type=changePassword'
    });
  },

  // 显示关于我们
  showAboutUs() {
    const app = getApp();
    const version = app.globalData.version || '1.0.0';
    wx.showModal({
      title: '关于我们',
      content: `慧养社\n版本：${version}\n\n我们致力于为老年人提供便捷、贴心的社区养老服务，包括生活服务、健康管理、社区活动等。\n\n让科技赋能养老，让生活更加美好！`,
      showCancel: false,
      confirmText: '确定'
    });
  },

  // 显示隐私政策
  showPrivacyPolicy() {
    wx.navigateTo({
      url: '/pages/agreement/agreement?type=privacy'
    });
  },

  // 注销账号
  deleteAccount() {
    const app = getApp();
    if (!app.globalData.userInfo) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      setTimeout(() => {
        wx.redirectTo({ url: '/pages/auth/auth' });
      }, 1000);
      return;
    }
    
    wx.showModal({
      title: '确认注销',
      content: '注销账号将删除您的所有数据，包括健康记录、订单、求助记录等，此操作不可恢复。确定要继续吗？',
      success: (res) => {
        if (res.confirm) {
          // 再次确认
          wx.showModal({
            title: '再次确认',
            content: '您确定要永久注销账号吗？所有数据将被删除，不可恢复。',
            success: (res) => {
              if (res.confirm) {
                wx.showLoading({ title: '处理中...' });
                
                wx.cloud.callFunction({
                  name: 'deleteAccount',
                  data: {}
                }).then(res => {
                  wx.hideLoading();
                  if (res.result && res.result.success) {
                    wx.showToast({
                      title: '账号注销成功',
                      icon: 'success',
                      duration: 2000
                    });
                    
                    // 清除本地存储和全局变量
                    const app = getApp();
                    app.globalData.userInfo = null;
                    app.globalData.openid = null;
                    
                    try {
                      wx.clearStorageSync();
                    } catch (error) {
                      console.error('清除存储失败', error);
                    }
                    
                    // 跳转到登录页面
                    setTimeout(() => {
                      wx.redirectTo({
                        url: '/pages/auth/auth'
                      });
                    }, 2000);
                  } else {
                    wx.showToast({
                      title: res.result.message || '注销失败',
                      icon: 'none'
                    });
                  }
                }).catch(() => {
                  wx.hideLoading();
                  wx.showToast({
                    title: '注销失败，请重试',
                    icon: 'none'
                  });
                });
              }
            }
          });
        }
      }
    });
  },

  // 下拉刷新处理
  onPullDownRefresh() {
    this.getUserInfo();
    // 停止下拉刷新动画
    setTimeout(() => {
      wx.stopPullDownRefresh();
    }, 1000);
  },

  // 检测是否为管理员（主管理员或子管理员）
  checkAdminWhitelist() {
    const app = getApp();
    const openid = app.globalData.openid;
    
    if (!openid) {
      return;
    }
    
    wx.cloud.callFunction({
      name: 'checkAdminWhitelist',
      data: {
        openid: openid
      }
    }).then(res => {
      if (res.result && res.result.success) {
        this.setData({
          showAdminEntry: res.result.isAdmin,
          adminType: res.result.adminType,
          adminToken: wx.getStorageSync('adminToken')
        });
      }
    }).catch(() => {
    });
  },

  // 跳转到管理员登录页面或管理后台
  gotoAdminLogin() {
    // 检查是否已登录管理员
    const adminToken = wx.getStorageSync('adminToken');
    const adminInfoStr = wx.getStorageSync('adminInfo');
    
    if (adminToken && adminInfoStr) {
      // 已登录，直接进入管理后台
      try {
        const adminInfo = JSON.parse(adminInfoStr);
        // 所有管理员都跳转到主管理员后台
        wx.redirectTo({
          url: '/pages/admin/dashboard/dashboard'
        });
      } catch (error) {
        console.error('解析管理员信息失败:', error);
        // 解析失败，跳转到登录页
        wx.redirectTo({
          url: '/pages/admin/login/login'
        });
      }
    } else {
      // 未登录，跳转到登录页面
      wx.showModal({
        title: '确认操作',
        content: '确定要进入管理员登录页面吗？',
        success: (res) => {
          if (res.confirm) {
            wx.redirectTo({
              url: '/pages/admin/login/login'
            });
          }
        }
      });
    }
  },

  // 紧急入口：连续点击5次系统设置
  tapCount: 0,
  tapTimer: null,
  handleEmergencyEntry() {
    this.tapCount++;
    
    // 清除之前的定时器
    if (this.tapTimer) {
      clearTimeout(this.tapTimer);
    }
    
    // 设置新的定时器，2秒内点击5次
    this.tapTimer = setTimeout(() => {
      this.tapCount = 0;
    }, 2000);
    
    // 连续点击5次，显示紧急登录入口
    if (this.tapCount === 5) {
      wx.showModal({
        title: '紧急管理员入口',
        content: '是否进入管理员登录页面？',
        success: (res) => {
          if (res.confirm) {
            wx.redirectTo({
              url: '/pages/admin/login/login'
            });
          }
        }
      });
      this.tapCount = 0;
    }
  }
});