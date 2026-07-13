// pages/familyLogin/familyLogin.js
Page({
  data: {
    isLoginMode: true, // true: 登录模式, false: 注册模式
    role: 'family', // 固定为家属角色
    bindingCode: '',
    showBindingForm: false
  },

  onLoad() {
    // 延迟检查登录状态，避免阻塞页面渲染
    setTimeout(() => {
      // 检查是否已经登录
      const app = getApp();
      if (app.globalData.userInfo) {
        // 检查用户角色
        if (app.globalData.userInfo.role === 'elder') {
          // 是老人角色，显示错误提示
          wx.showToast({ title: '权限不足，请使用家属账号登录', icon: 'none' });
          setTimeout(() => {
            wx.redirectTo({
              url: '/pages/auth/auth'
            });
          }, 1000);
          return;
        } else if (app.globalData.userInfo.role === 'family') {
          // 是家属角色，检查是否已绑定老人
          this.checkBindingStatus();
        }
      }
    }, 50);
  },

  // 切换登录/注册模式
  toggleMode() {
    this.setData({
      isLoginMode: !this.data.isLoginMode
    });
  },

  // 登录
  login() {
    const app = getApp();
    console.log('开始登录...');
    
    // 请求获取用户信息权限
    wx.getUserProfile({
      desc: '用于完善用户资料',
      success: (res) => {
        const userInfo = res.userInfo;
        console.log('获取用户信息成功:', userInfo);
        
        // 调用微信登录云函数，传递用户信息
        wx.cloud.callFunction({
          name: 'login',
          data: {
            role: 'family',
            userInfo: userInfo
          },
          success: res => {
            console.log('家属登录成功', res);
            if (res.result.success) {
              console.log('设置全局用户信息...');
              app.globalData.openid = res.result.openid;
              app.globalData.userInfo = res.result.userInfo;
              console.log('全局用户信息设置完成:', app.globalData.userInfo);
              
              // 检查用户角色
              if (app.globalData.userInfo.role !== 'family') {
                wx.showToast({ title: '权限不足，请使用家属账号登录', icon: 'none' });
                setTimeout(() => {
                  wx.redirectTo({ url: '/pages/auth/auth' });
                }, 1000);
                return;
              }
              
              // 检查绑定状态
              console.log('开始检查绑定状态...');
              this.checkBindingStatus();
            } else {
              wx.showToast({ title: '登录失败', icon: 'none' });
            }
          },
          fail: err => {
            console.error('登录失败', err);
            wx.showToast({ title: '登录失败', icon: 'none' });
          }
        });
      },
      fail: (err) => {
        // 用户拒绝授权，仍然可以登录，但是不会获取用户信息
        console.log('用户拒绝授权，继续登录...');
        wx.cloud.callFunction({
          name: 'login',
          data: { role: 'family' },
          success: res => {
            console.log('家属登录成功', res);
            if (res.result.success) {
              console.log('设置全局用户信息...');
              app.globalData.openid = res.result.openid;
              app.globalData.userInfo = res.result.userInfo;
              console.log('全局用户信息设置完成:', app.globalData.userInfo);
              
              // 检查用户角色
              if (app.globalData.userInfo.role !== 'family') {
                wx.showToast({ title: '权限不足，请使用家属账号登录', icon: 'none' });
                setTimeout(() => {
                  wx.redirectTo({ url: '/pages/auth/auth' });
                }, 1000);
                return;
              }
              
              // 检查绑定状态
              console.log('开始检查绑定状态...');
              this.checkBindingStatus();
            } else {
              wx.showToast({ title: '登录失败', icon: 'none' });
            }
          },
          fail: err => {
            console.error('登录失败', err);
            wx.showToast({ title: '登录失败', icon: 'none' });
          }
        });
      }
    });
  },

  // 检查绑定状态
  checkBindingStatus() {
    const app = getApp();
    console.log('进入checkBindingStatus函数');
    console.log('全局用户信息:', app.globalData.userInfo);
    console.log('用户角色:', app.globalData.userInfo ? app.globalData.userInfo.role : '无');
    
    if (app.globalData.userInfo && app.globalData.userInfo.role === 'family') {
      console.log('是家属角色');
      console.log('linkedElder:', app.globalData.userInfo.linkedElder);
      
      if (app.globalData.userInfo.linkedElder) {
        console.log('已绑定老人，准备跳转到家属首页');
        wx.redirectTo({
          url: '../familyIndex/familyIndex',
          success: function(res) {
            console.log('跳转成功', res);
          },
          fail: function(err) {
            console.error('跳转失败', err);
          }
        });
      } else {
        console.log('未绑定老人，准备显示绑定表单');
        this.setData({ showBindingForm: true });
        console.log('绑定表单显示状态:', this.data.showBindingForm);
      }
    } else {
      console.log('不是家属角色或用户信息不存在');
    }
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
          
          // 重新登录以获取最新的用户信息
          console.log('重新登录以获取最新的用户信息...');
          wx.cloud.callFunction({
            name: 'login',
            data: { role: 'family' },
            success: loginRes => {
              if (loginRes.result.success) {
                console.log('重新登录成功，获取最新用户信息:', loginRes.result.userInfo);
                // 更新全局用户信息
                app.globalData.openid = loginRes.result.openid;
                app.globalData.userInfo = loginRes.result.userInfo;
                // 跳转到家属首页
                setTimeout(() => {
                  wx.redirectTo({
                    url: '../familyIndex/familyIndex'
                  });
                }, 1500);
              } else {
                console.error('重新登录失败:', loginRes.result);
                // 即使重新登录失败，也跳转到家属首页
                setTimeout(() => {
                  wx.redirectTo({
                    url: '../familyIndex/familyIndex'
                  });
                }, 1500);
              }
            },
            fail: loginErr => {
              console.error('重新登录失败:', loginErr);
              // 即使重新登录失败，也跳转到家属首页
              setTimeout(() => {
                wx.redirectTo({
                  url: '../familyIndex/familyIndex'
                });
              }, 1500);
            }
          });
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

  // 取消绑定
  cancelBinding() {
    // 回到登录注册页面
    wx.redirectTo({
      url: '/pages/auth/auth'
    });
  },

  // 跳转到首页
  goToHome() {
    wx.reLaunch({
      url: '/pages/index/index'
    });
  }
});