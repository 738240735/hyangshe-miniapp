// pages/admin/admin-edit/admin-edit.js
Page({
  data: {
    isEdit: false,
    adminId: '',
    loading: false,
    formData: {
      username: '',
      password: '',
      name: '',
      phone: '',
      role_type: 0,
      openid: ''
    }
  },

  onLoad(options) {
    this.checkLoginStatus();
    if (options && options.adminId) {
      this.setData({ isEdit: true, adminId: options.adminId });
      this.fetchAdminInfo(options.adminId);
    } else if (options && options.type === 'sub') {
      // 设置默认角色类型为子管理员
      this.setData({ 'formData.role_type': 1 });
    }
  },

  checkLoginStatus() {
    const token = wx.getStorageSync('adminToken');
    const adminInfoStr = wx.getStorageSync('adminInfo');
    
    if (!token || !adminInfoStr) {
      wx.redirectTo({ url: '../login/login' });
      return false;
    }
    return true;
  },

  async fetchAdminInfo(adminId) {
    try {
      const { result } = await wx.cloud.callFunction({
        name: 'getAdmins'
      });

      if (result && result.success) {
        const admin = result.admins.find(a => a._id === adminId);
        if (admin) {
          this.setData({
            formData: {
              username: admin.username,
              password: '',
              name: admin.name || '',
              phone: admin.phone || '',
              role_type: admin.role_type || 0,
              openid: admin.openid || ''
            }
          });
        }
      }
    } catch (error) {
      console.error('获取管理员信息失败:', error);
      wx.showToast({ title: '获取管理员信息失败', icon: 'none' });
    }
  },

  handleInput(e) {
    const field = e.currentTarget.dataset.field;
    const value = e.detail.value;
    this.setData({ [`formData.${field}`]: value });
  },

  handleRoleTypeChange(e) {
    const role_type = parseInt(e.detail.value);
    this.setData({ 'formData.role_type': role_type });
  },

  async handleSubmit(e) {
    if (!this.validateForm()) return;

    this.setData({ loading: true });

    try {
      let result;
      if (this.data.isEdit) {
        // 编辑管理员
        result = await wx.cloud.callFunction({
          name: 'updateAdmin',
          data: {
            adminId: this.data.adminId,
            ...this.data.formData
          }
        });
      } else {
        // 添加管理员
        result = await wx.cloud.callFunction({
          name: 'createAdmin',
          data: this.data.formData
        });
      }

      if (result.result && result.result.success) {
        wx.showToast({
          title: this.data.isEdit ? '修改成功' : '添加成功',
          icon: 'success'
        });
        wx.navigateBack();
      } else {
        wx.showToast({
          title: result.result.message || '操作失败',
          icon: 'none'
        });
      }
    } catch (error) {
      console.error('操作失败:', error);
      wx.showToast({ title: '操作失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  validateForm() {
    const { username, password, name, phone, role_type, openid } = this.data.formData;
    const { isEdit } = this.data;

    if (!username) {
      wx.showToast({ title: '请输入用户名', icon: 'none' });
      return false;
    }

    if (!isEdit && !password) {
      wx.showToast({ title: '请输入密码', icon: 'none' });
      return false;
    }

    if (!name) {
      wx.showToast({ title: '请输入姓名', icon: 'none' });
      return false;
    }

    if (!phone) {
      wx.showToast({ title: '请输入电话', icon: 'none' });
      return false;
    }

    if (role_type !== 0 && !openid) {
      wx.showToast({ title: '请输入管理员的OpenID', icon: 'none' });
      return false;
    }

    return true;
  },


});