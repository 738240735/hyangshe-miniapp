// pages/familyProfile/familyProfile.js
Page({
  data: {
    userInfo: null,
    elderInfo: null,
    bindingCode: '',
    isLoading: true,
    // 动画状态
    animations: {
      userInfo: false,
      elderInfo: false,
      settings: false
    },
    showAdminEntry: false,
    adminType: null,
    adminToken: null
  },

  onLoad() {
    const app = getApp();
    this.setData({
      adminToken: wx.getStorageSync('adminToken')
    });
    this.checkLoginStatus();
  },

  // 检查登录状态
  checkLoginStatus() {
    const app = getApp();
    
    // 白名单检测：个人中心页面允许未登录访问，显示管理员登录入口
    if (app.globalData.userInfo) {
      if (app.globalData.userInfo.role !== 'family') {
        // 不是家属角色，跳转到统一登录页
        wx.showToast({ title: '权限不足，请使用家属账号登录', icon: 'none' });
        setTimeout(() => {
          wx.redirectTo({
            url: '/pages/auth/auth'
          });
        }, 1000);
        return;
      }

      this.setData({
        userInfo: app.globalData.userInfo
      });

      // 加载老人信息
      this.loadElderInfo();
      
      // 检测是否为管理员
      this.checkAdminWhitelist();
    } else {
      // 未登录状态，显示管理员登录入口
      this.setData({
        isLoading: false
      });
    }
  },

  // 加载老人信息
  loadElderInfo() {
    const app = getApp();
    const userId = app.globalData.userInfo ? app.globalData.userInfo._id : null;
    
    wx.cloud.callFunction({
      name: 'bindElder',
      data: {
        action: 'getLinkedElder',
        userId: userId
      },
      success: res => {
        if (res.result.success) {
          this.setData({
            elderInfo: res.result.elderInfo,
            isLoading: false
          });
          // 初始化动画
          this.initAnimations();
        } else {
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

  // 初始化动画
  initAnimations() {
    setTimeout(() => {
      this.setData({
        'animations.userInfo': true,
        'animations.elderInfo': true,
        'animations.settings': true
      });
    }, 100);
  },

  // 刷新页面
  refreshPage() {
    this.setData({ isLoading: true });
    this.loadElderInfo();
  },

  // 退出登录
  logout() {
    console.log('=== family logout function called ===');
    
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
        
        // 跳转到统一登录页面
        setTimeout(() => {
          console.log('Redirecting to main login page');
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

  // 跳转到首页
  gotoHome() {
    wx.redirectTo({
      url: '../familyIndex/familyIndex'
    });
  },

  // 返回上一级页面
  backToHome() {
    wx.navigateBack({
      delta: 1
    });
  },

  // 跳转到个人中心
  gotoProfile() {
    // 已经在个人中心页面，无需跳转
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

  // 编辑个人信息
  editUserInfo(e) {
    const userInfo = this.data.userInfo;
    const infoLabel = e.currentTarget.dataset.label || 'nickname';
    
    let title = '编辑昵称';
    let placeholder = '请输入新的昵称';
    let currentValue = userInfo.nickname || '';
    
    if (infoLabel === 'realName') {
      title = '编辑真实姓名';
      placeholder = '请输入真实姓名';
      currentValue = userInfo.realName || '';
    } else if (infoLabel === 'phone') {
      title = '编辑手机号';
      placeholder = '请输入新的手机号';
      currentValue = userInfo.phone || '';
    }
    
    wx.showModal({
      title: title,
      cancelText: '取消',
      confirmText: '保存',
      editable: true,
      placeholderText: placeholder,
      defaultText: currentValue,
      success: (res) => {
        if (res.confirm && res.content) {
          // 调用云函数更新用户信息
          wx.showLoading({ title: '更新中...' });
          const updateData = {
            userId: userInfo._id
          };
          updateData[infoLabel] = res.content;
          
          wx.cloud.callFunction({
            name: 'updateUserInfo',
            data: updateData
          }).then(res => {
            wx.hideLoading();
            if (res.result.success) {
              // 更新本地数据
              const app = getApp();
              app.globalData.userInfo[infoLabel] = res.content;
              this.setData({
                userInfo: app.globalData.userInfo
              });
              wx.showToast({ title: '更新成功', icon: 'success' });
            } else {
              wx.showToast({ title: '更新失败', icon: 'none' });
            }
          }).catch(err => {
            wx.hideLoading();
            console.error('更新用户信息失败:', err);
            wx.showToast({ title: '更新失败', icon: 'none' });
          });
        }
      }
    });
  },

  // 修改密码
  changePassword() {
    wx.navigateTo({
      url: '../auth/auth?type=changePassword'
    });
  },

  // 注销账号
  deleteAccount() {
    wx.showModal({
      title: '确认注销',
      content: '注销账号将删除您的所有数据，包括绑定关系、订单、求助记录等，此操作不可恢复。确定要继续吗？',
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
                        url: '../familyLogin/familyLogin'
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

  // 页面显示时
  onShow() {
    const app = getApp();
    this.setData({
      adminToken: wx.getStorageSync('adminToken')
    });
    
    // 如果已登录，检测是否为管理员
    if (app.globalData.userInfo) {
      this.checkAdminWhitelist();
    }
  },
  
  // 下拉刷新处理
  onPullDownRefresh() {
    this.refreshPage();
    // 停止下拉刷新动画
    setTimeout(() => {
      wx.stopPullDownRefresh();
    }, 1000);
  },
  
  // 输入绑定邀请码
  inputBindingCode(e) {
    this.setData({
      bindingCode: e.detail.value
    });
  },

  // 绑定老人
  bindElder() {
    const { bindingCode } = this.data;
    if (!bindingCode) {
      wx.showToast({ title: '请输入绑定邀请码', icon: 'none' });
      return;
    }

    const app = getApp();
    const userId = app.globalData.userInfo ? app.globalData.userInfo._id : null;
    
    if (!userId) {
      wx.showToast({ title: '用户信息不存在，请重新登录', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '绑定中...' });
    wx.cloud.callFunction({
      name: 'bindElder',
      data: {
        action: 'bindByCode',
        bindingCode: bindingCode,
        userId: userId
      },
      success: res => {
        wx.hideLoading();
        console.log('绑定结果', res);
        if (res.result.success) {
          wx.showToast({ title: '绑定成功', icon: 'success' });
          // 更新全局用户信息
          app.globalData.userInfo.linkedElder = res.result.elderInfo._id;
          app.globalData.userInfo.elderInfo = res.result.elderInfo;
          
          // 重新加载老人信息
          this.loadElderInfo();
        } else {
          wx.showToast({ title: res.result.message, icon: 'none' });
        }
      },
      fail: err => {
        wx.hideLoading();
        console.error('绑定失败', err);
        wx.showToast({ title: '绑定失败', icon: 'none' });
      }
    });
  },

  // 紧急入口：连续点击5次刷新信息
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