// 管理员个人中心页面
Page({
  data: {
    adminInfo: null,
    loading: true,
    roleTypeText: ''
  },

  // 页面加载
  onLoad() {
    this.checkLoginStatus();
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
      
      // 获取角色类型文本
      const roleTypeText = this.getRoleTypeText(adminInfo.role_type);
      
      this.setData({
        adminInfo: adminInfo,
        roleTypeText: roleTypeText,
        loading: false
      });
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

  // 获取角色类型文本
  getRoleTypeText(roleType) {
    switch (roleType) {
      case 0:
        return '超级管理员';
      case 1:
        return '商家总管';
      case 2:
        return '运营客服';
      case 3:
        return '护理主管';
      case 4:
        return '工作人员';
      default:
        return '未知角色';
    }
  },

  // 获取权限文本
  getPermissionText(permission) {
    const permissionMap = {
      'dashboard': '数据概览',
      'orders': '订单管理',
      'emergencies': '紧急求助',
      'help': '邻里求助',
      'users': '用户管理',
      'content': '内容管理',
      'sub-admins': '子管理员',
      'health': '健康管理'
    };
    return permissionMap[permission] || permission;
  },

  // 格式化时间
  formatTime(timestamp) {
    if (!timestamp) return '未知';
    const date = new Date(timestamp);
    return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  },



  // 编辑资料
  onEditProfile() {
    wx.showToast({
      title: '编辑资料功能开发中',
      icon: 'none'
    });
  },

  // 修改密码
  onChangePassword() {
    wx.navigateTo({
      url: '../admin-change-password/admin-change-password'
    });
  }
});