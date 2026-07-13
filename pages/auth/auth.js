// pages/auth/auth.js
Page({
  data: {
    // 登录/注册模式：login/register
    mode: 'login',
    // 角色选择：elder/family
    selectedRole: 'elder',
    // 是否为修改密码模式
    isChangePassword: false,
    // 表单数据
    formData: {
      phone: '',
      password: '',
      confirmPassword: '',
      oldPassword: '',
      newPassword: '',
      confirmNewPassword: ''
    },
    // 加载状态
    isLoading: false,
    // 协议同意状态
    agreementChecked: false,
    // 是否显示管理员入口
    showAdminEntry: false,
    // 防止重复弹窗
    isShowingModal: false
  },

  onLoad(options) {
    // 检查是否为修改密码模式
    if (options && options.type === 'changePassword') {
      this.setData({ isChangePassword: true });
    } else {
      // 快速设置初始状态
      this.setData({
        mode: 'login',
        selectedRole: 'elder',
        isChangePassword: false,
        formData: {
          phone: '',
          password: '',
          confirmPassword: '',
          oldPassword: '',
          newPassword: '',
          confirmNewPassword: ''
        },
        isLoading: false,
        agreementChecked: false,
        showAdminEntry: false,
        isShowingModal: false
      });
      
      // 延迟清除用户信息，避免阻塞页面渲染
      setTimeout(() => {
        // 清除之前的用户信息
        const app = getApp();
        app.globalData.userInfo = null;
        app.globalData.openid = null;
        
        // 清除本地存储
        try {
          wx.clearStorageSync();
        } catch (error) {
          console.error('清除本地存储失败', error);
        }
      }, 50);
    }
  },

  // 切换登录/注册模式
  toggleMode() {
    this.setData({
      mode: this.data.mode === 'login' ? 'register' : 'login'
    });
  },

  // 选择角色
  selectRole(e) {
    this.setData({
      selectedRole: e.currentTarget.dataset.role
    });
  },

  // 输入手机号
  inputPhone(e) {
    this.setData({
      'formData.phone': e.detail.value
    });
  },

  // 输入密码
  inputPassword(e) {
    this.setData({
      'formData.password': e.detail.value
    });
  },

  // 输入确认密码
  inputConfirmPassword(e) {
    this.setData({
      'formData.confirmPassword': e.detail.value
    });
  },

  // 验证表单
  validateForm() {
    const { phone, password, confirmPassword } = this.data.formData;
    const { mode, agreementChecked } = this.data;
    
    // 验证手机号
    const phoneRegex = /^1[3-9]\d{9}$/;
    if (!phoneRegex.test(phone)) {
      wx.showToast({
        title: '请输入正确的手机号', 
        icon: 'none',
        duration: 2000,
        mask: true
      });
      this.setData({ 'formData.phone': '' });
      return false;
    }
    
    // 验证密码
    if (password.length < 6) {
      wx.showToast({
        title: '密码长度至少6位', 
        icon: 'none',
        duration: 2000,
        mask: true
      });
      return false;
    }
    
    // 注册模式下验证确认密码
    if (mode === 'register' && password !== confirmPassword) {
      wx.showToast({
        title: '两次输入的密码不一致', 
        icon: 'none',
        duration: 2000,
        mask: true
      });
      this.setData({ 'formData.confirmPassword': '' });
      return false;
    }
    
    // 验证协议同意
    if (!agreementChecked) {
      wx.showToast({
        title: '请阅读并同意用户协议和隐私协议', 
        icon: 'none',
        duration: 2000,
        mask: true
      });
      // 添加动画效果
      this.setData({ agreementChecked: false });
      return false;
    }
    
    return true;
  },

  // 保存用户信息
  saveUserInfo(userInfo, openid) {
    // 保存用户信息到全局变量
    const app = getApp();
    app.globalData.userInfo = userInfo;
    app.globalData.openid = openid;
    
    // 保存到本地存储，实现自动登录
    try {
      const CacheManager = require('../../utils/cache.js');
      CacheManager.setForever('userInfo', userInfo);
      CacheManager.setForever('openid', openid);
    } catch (error) {
      console.error('保存登录信息失败', error);
    }
  },
  
  // 检查角色匹配并处理跳转
  checkRoleAndRedirect(selectedRole, userInfo) {
    // 检查选择的角色与实际角色是否匹配
    if (selectedRole !== userInfo.role) {
      // 角色不匹配，显示弹窗提示
      if (!this.data.isShowingModal) {
        this.setData({ isShowingModal: true });
        wx.showModal({
          title: '角色不匹配',
          content: selectedRole === 'elder' ? '该账号为家属账号，请选择家属登录' : '该账号为老人账号，请选择老人登录',
          showCancel: false,
          confirmText: '确定',
          success: () => {
            // 不自动跳转，让用户重新选择角色
            this.setData({ isShowingModal: false });
          },
          complete: () => {
            this.setData({ isShowingModal: false });
          }
        });
      }
    } else {
      // 角色匹配，跳转到对应首页
      if (userInfo.role === 'elder') {
        // 老人角色跳转到老人首页
        wx.switchTab({
          url: '../index/index'
        });
      } else {
        // 家属角色跳转到家属首页
        wx.redirectTo({
          url: '../family/familyIndex/familyIndex'
        });
      }
    }
  },
  
  // 处理登录成功
  handleLoginSuccess(selectedRole, userInfo, openid) {
    // 保存用户信息
    this.saveUserInfo(userInfo, openid);
    // 检查角色并处理跳转
    this.checkRoleAndRedirect(selectedRole, userInfo);
  },
  
  // 提交表单
  submitForm() {
    const { selectedRole, formData } = this.data;
    
    if (!this.validateForm()) {
      return;
    }
    
    this.setData({ isLoading: true });
    
    const { mode } = this.data;
    const { phone, password } = formData;
    
    // 调用登录/注册云函数
    wx.cloud.callFunction({
      name: 'auth',
      data: {
        action: mode === 'login' ? 'login' : 'register',
        role: selectedRole,
        phone: phone,
        password: password
      },
      success: res => {
        this.setData({ isLoading: false });
        
        if (res.result.success) {
          // 处理登录成功
          this.handleLoginSuccess(selectedRole, res.result.userInfo, res.result.openid);
        } else {
          wx.showToast({ title: res.result.message || '操作失败', icon: 'none' });
        }
      },
      fail: err => {
        this.setData({ isLoading: false });
        wx.showToast({ title: '网络错误，请稍后重试', icon: 'none' });
      }
    });
  },

  // 微信一键登录
  wechatLogin(e) {
    const { selectedRole, agreementChecked } = this.data;
    
    // 验证协议同意
    if (!agreementChecked) {
      wx.showToast({ title: '请阅读并同意用户协议和隐私协议', icon: 'none' });
      return;
    }
    
    // 检查是否通过 bindgetuserinfo 传递了用户信息
    if (e.detail && e.detail.userInfo) {
      // 通过新的授权方式获取到了用户信息
      const userInfo = e.detail.userInfo;
      this.setData({ isLoading: true });
      
      // 调用微信登录云函数，传递用户信息
      wx.cloud.callFunction({
        name: 'login',
        data: {
          role: selectedRole,
          userInfo: userInfo
        },
        success: res => {
          this.setData({ isLoading: false });
          
          if (res.result.success) {
            // 处理登录成功
            this.handleLoginSuccess(selectedRole, res.result.userInfo, res.result.openid);
          } else {
            wx.showToast({ title: '登录失败', icon: 'none' });
          }
        },
        fail: err => {
          this.setData({ isLoading: false });
          wx.showToast({ title: '登录失败', icon: 'none' });
        }
      });
    } else {
      // 传统方式：请求获取用户信息权限
      wx.getUserProfile({
        desc: '用于完善用户资料',
        success: (res) => {
          const userInfo = res.userInfo;
          this.setData({ isLoading: true });
          
          // 调用微信登录云函数，传递用户信息
          wx.cloud.callFunction({
            name: 'login',
            data: {
              role: selectedRole,
              userInfo: userInfo
            },
            success: res => {
              this.setData({ isLoading: false });
              
              if (res.result.success) {
            // 处理登录成功
            this.handleLoginSuccess(selectedRole, res.result.userInfo, res.result.openid);
          } else {
            wx.showToast({ title: '登录失败', icon: 'none' });
          }
            },
            fail: err => {
              // 用户拒绝授权，仍然可以登录，但是不会获取用户信息
              this.setData({ isLoading: true });
              
              // 调用微信登录云函数，不传递用户信息
              wx.cloud.callFunction({
                name: 'login',
                data: {
                  role: selectedRole
                },
                success: res => {
                  this.setData({ isLoading: false });
                  
                  if (res.result.success) {
                    // 处理登录成功
                    this.handleLoginSuccess(selectedRole, res.result.userInfo, res.result.openid);
                  } else {
                    wx.showToast({ title: '登录失败', icon: 'none' });
                  }
                },
                fail: err => {
                  this.setData({ isLoading: false });
                  wx.showToast({ title: '登录失败', icon: 'none' });
                }
              });
            }
          });
        }
      });
    }
  },

  // 输入旧密码
  inputOldPassword(e) {
    this.setData({ 'formData.oldPassword': e.detail.value });
  },

  // 输入新密码
  inputNewPassword(e) {
    this.setData({ 'formData.newPassword': e.detail.value });
  },

  // 输入确认新密码
  inputConfirmNewPassword(e) {
    this.setData({ 'formData.confirmNewPassword': e.detail.value });
  },

  // 验证修改密码表单
  validateChangePasswordForm() {
    const { oldPassword, newPassword, confirmNewPassword } = this.data.formData;
    
    // 验证旧密码
    if (!oldPassword) {
      wx.showToast({
        title: '请输入旧密码', 
        icon: 'none',
        duration: 2000,
        mask: true
      });
      return false;
    }
    
    // 验证新密码
    if (newPassword.length < 6) {
      wx.showToast({
        title: '新密码长度至少6位', 
        icon: 'none',
        duration: 2000,
        mask: true
      });
      return false;
    }
    
    // 验证新密码复杂度
    const passwordRegex = /^(?=.*[a-zA-Z])(?=.*\d)[a-zA-Z\d]{6,}$/;
    if (!passwordRegex.test(newPassword)) {
      wx.showToast({
        title: '新密码必须包含字母和数字', 
        icon: 'none',
        duration: 2000,
        mask: true
      });
      return false;
    }
    
    // 验证确认新密码
    if (newPassword !== confirmNewPassword) {
      wx.showToast({
        title: '两次输入的新密码不一致', 
        icon: 'none',
        duration: 2000,
        mask: true
      });
      this.setData({ 'formData.confirmNewPassword': '' });
      return false;
    }
    
    // 验证新密码与旧密码不同
    if (newPassword === oldPassword) {
      wx.showToast({
        title: '新密码不能与旧密码相同', 
        icon: 'none',
        duration: 2000,
        mask: true
      });
      this.setData({ 'formData.newPassword': '', 'formData.confirmNewPassword': '' });
      return false;
    }
    
    return true;
  },

  // 提交修改密码
  submitChangePassword() {
    if (!this.validateChangePasswordForm()) {
      return;
    }
    
    this.setData({ isLoading: true });
    
    const { oldPassword, newPassword } = this.data.formData;
    const app = getApp();
    const userInfo = app.globalData.userInfo;
    
    if (!userInfo) {
      wx.hideLoading();
      wx.showToast({ title: '用户未登录', icon: 'none' });
      return;
    }
    
    // 调用修改密码云函数
    wx.cloud.callFunction({
      name: 'updateUserInfo',
      data: {
        userId: userInfo._id,
        oldPassword: oldPassword,
        newPassword: newPassword,
        action: 'changePassword'
      }
    }).then(res => {
      this.setData({ isLoading: false });
      if (res.result.success) {
        wx.showToast({ title: '密码修改成功', icon: 'success' });
        // 返回到个人中心页面
        wx.navigateBack();
      } else {
        wx.showToast({ title: res.result.message || '密码修改失败', icon: 'none' });
      }
    }).catch(() => {
      this.setData({ isLoading: false });
      wx.showToast({ title: '网络错误，请稍后重试', icon: 'none' });
    });
  },

  // 返回按钮
  goBack() {
    wx.navigateBack();
  },

  // 跳转到管理员登录页面
  gotoAdminLogin() {
    wx.showModal({
      title: '确认操作',
      content: '确定要进入管理员登录页面吗？',
      success: (res) => {
        if (res.confirm) {
          wx.redirectTo({
            url: '../admin/login/login'
          });
        }
      }
    });
  },

  // 切换协议同意状态
  toggleAgreement() {
    this.setData({
      agreementChecked: !this.data.agreementChecked
    });
  },

  // 打开用户协议
  openUserAgreement() {
    console.log('打开用户协议');
    wx.navigateTo({
      url: '/pages/agreement/agreement?type=user'
    });
  },

  // 打开隐私协议
  openPrivacyPolicy() {
    console.log('打开隐私协议');
    wx.navigateTo({
      url: '/pages/agreement/agreement?type=privacy'
    });
  },

  // 返回首页
  goToHome() {
    wx.reLaunch({
      url: '/pages/index/index'
    });
  }
});