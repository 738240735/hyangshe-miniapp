吧// pages/admin/admin-change-password/admin-change-password.js
const TokenManager = require('../utils/tokenManager.js');
const PasswordValidator = require('../utils/passwordValidator.js');

Page({
  data: {
    // 表单数据
    formData: {
      oldPassword: '',
      newPassword: '',
      confirmNewPassword: ''
    },
    // 加载状态
    isLoading: false,
    // 密码强度
    passwordStrength: '弱'
  },

  // 页面加载
  onLoad() {
    this.checkLoginStatus();
  },

  // 检查登录状态
  checkLoginStatus() {
    if (!TokenManager.validateToken()) {
      // 未登录，跳转到登录页
      wx.redirectTo({
        url: '../login/login'
      });
      return false;
    }
    
    const adminInfoStr = wx.getStorageSync('adminInfo');
    if (!adminInfoStr) {
      // 未登录，跳转到登录页
      wx.redirectTo({
        url: '../login/login'
      });
      return false;
    }
    return true;
  },

  // 输入旧密码
  inputOldPassword(e) {
    this.setData({ 'formData.oldPassword': e.detail.value });
  },

  // 输入新密码
  inputNewPassword(e) {
    const newPassword = e.detail.value;
    this.setData({ 'formData.newPassword': newPassword });
    // 检查密码强度
    const strength = PasswordValidator.getStrength(newPassword);
    this.setData({ passwordStrength: strength });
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
    const passwordValidation = PasswordValidator.validate(newPassword);
    if (!passwordValidation.valid) {
      wx.showToast({
        title: passwordValidation.errors[0], 
        icon: 'none',
        duration: 2000,
        mask: true
      });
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
    
    return true;
  },

  // 提交修改密码
  submitChangePassword() {
    if (!this.validateChangePasswordForm()) {
      return;
    }
    
    this.setData({ isLoading: true });
    
    const { oldPassword, newPassword } = this.data.formData;
    const adminInfoStr = wx.getStorageSync('adminInfo');
    
    console.log('adminInfoStr:', adminInfoStr);
    
    let adminInfo;
    
    try {
      adminInfo = JSON.parse(adminInfoStr);
      console.log('解析后的adminInfo:', adminInfo);
    } catch (error) {
      console.error('解析adminInfo失败:', error);
      this.setData({ isLoading: false });
      wx.showToast({ title: '管理员信息解析失败', icon: 'none' });
      return;
    }
    
    // 检查adminInfo结构
    if (!adminInfo) {
      console.error('adminInfo为空');
      this.setData({ isLoading: false });
      wx.showToast({ title: '管理员信息为空', icon: 'none' });
      return;
    }
    
    // 查找adminId字段，可能在不同的属性名中
    let adminId;
    if (adminInfo.adminId) {
      adminId = adminInfo.adminId;
    } else if (adminInfo._id) {
      adminId = adminInfo._id;
    } else if (adminInfo.id) {
      adminId = adminInfo.id;
    }
    
    console.log('找到的adminId:', adminId);
    
    if (!adminId) {
      this.setData({ isLoading: false });
      wx.showToast({ title: '管理员信息不完整，缺少ID', icon: 'none' });
      return;
    }
    
    // 调用修改密码云函数
    wx.cloud.callFunction({
      name: 'resetAdminPassword',
      data: {
        adminId: adminId,
        oldPassword: oldPassword,
        password: newPassword
      }
    }).then(res => {
      this.setData({ isLoading: false });
      console.log('修改密码结果:', res);
      
      if (res.result && res.result.success) {
        wx.showToast({
          title: '密码修改成功',
          icon: 'success',
          duration: 1500
        });
        
        // 延迟清理缓存并跳转到登录页面
        setTimeout(() => {
          // 清除管理员登录状态
          TokenManager.removeToken();
          
          // 跳转到登录页面让用户重新登录
          wx.redirectTo({
            url: '../login/login'
          });
        }, 1500);
      } else {
        wx.showToast({ 
          title: res.result.message || '密码修改失败', 
          icon: 'none'
        });
      }
    }).catch(err => {
      this.setData({ isLoading: false });
      console.error('修改密码失败:', err);
      wx.showToast({ title: '网络错误，请稍后重试', icon: 'none' });
    });
  },

  // 返回上一页
  goBack() {
    wx.navigateBack();
  }
});