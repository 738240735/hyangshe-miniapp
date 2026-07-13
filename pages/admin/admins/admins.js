// pages/admin/admins/admins.js
Page({
  data: {
    admins: [],
    filteredAdmins: [],
    loading: true,
    searchValue: ''
  },

  onLoad() {
    this.checkLoginStatus();
    this.fetchAdmins();
  },

  onShow() {
    if (this.data.admins.length === 0) {
      this.fetchAdmins();
    }
  },

  checkLoginStatus() {
    const adminToken = wx.getStorageSync('adminToken');
    if (!adminToken) {
      wx.redirectTo({
        url: '/pages/admin/login/login'
      });
      return false;
    }
    return true;
  },

  async fetchAdmins() {
    if (!this.checkLoginStatus()) return;

    try {
      const { result } = await wx.cloud.callFunction({
        name: 'getAdmins'
      });

      if (result.success) {
        this.setData({
          admins: result.admins,
          filteredAdmins: result.admins,
          loading: false
        });
      } else {
        wx.showToast({
          title: '获取管理员列表失败',
          icon: 'none'
        });
        this.setData({ loading: false });
      }
    } catch (error) {
      console.error('获取管理员列表失败:', error);
      wx.showToast({
        title: '获取管理员列表失败',
        icon: 'none'
      });
      this.setData({ loading: false });
    }
  },

  handleSearch(e) {
    const searchValue = e.detail.value;
    this.setData({ searchValue });
    this.filterAdmins();
  },

  clearSearch() {
    this.setData({ searchValue: '' });
    this.filterAdmins();
  },

  filterAdmins() {
    const { admins, searchValue } = this.data;
    const filteredAdmins = admins.filter(admin => {
      const matchesSearch = !searchValue || 
        admin.username.includes(searchValue) ||
        (admin.name && admin.name.includes(searchValue));
      return matchesSearch;
    });
    this.setData({ filteredAdmins });
  },

  handleAddAdmin() {
    wx.navigateTo({
      url: '/pages/admin/admin-edit/admin-edit'
    });
  },

  handleEditAdmin(e) {
    const adminId = e.currentTarget.dataset.admin_id;
    wx.navigateTo({
      url: `/pages/admin/admin-edit/admin-edit?adminId=${adminId}`
    });
  },

  handleViewLogs(e) {
    const adminId = e.currentTarget.dataset.admin_id;
    wx.navigateTo({
      url: `/pages/admin/admin-logs/admin-logs?adminId=${adminId}`
    });
  },

  handleDeleteAdmin(e) {
    const adminId = e.currentTarget.dataset.admin_id;
    
    wx.showModal({
      title: '确认删除',
      content: '确定要删除此管理员吗？此操作不可恢复。',
      success: async (res) => {
        if (res.confirm) {
          try {
            wx.showLoading({ title: '处理中...' });
            
            const { result } = await wx.cloud.callFunction({
              name: 'deleteAdmin',
              data: {
                adminId
              }
            });

            if (result.success) {
              // 从本地列表中移除
              const updatedAdmins = this.data.admins.filter(admin => admin.adminId !== adminId);
              this.setData({ admins: updatedAdmins, filteredAdmins: updatedAdmins });
              
              wx.showToast({
                title: '删除成功',
                icon: 'success'
              });
            } else {
              wx.showToast({
                title: '删除失败',
                icon: 'none'
              });
            }
          } catch (error) {
            console.error('删除管理员失败:', error);
            wx.showToast({
              title: '操作失败',
              icon: 'none'
            });
          } finally {
            wx.hideLoading();
          }
        }
      }
    });
  },

  handleToggleStatus(e) {
    const { adminId, status } = e.currentTarget.dataset;
    
    wx.showModal({
      title: '确认操作',
      content: `确定要${status === 'active' ? '启用' : '禁用'}此管理员吗？`,
      success: async (res) => {
        if (res.confirm) {
          try {
            wx.showLoading({ title: '处理中...' });
            
            const { result } = await wx.cloud.callFunction({
              name: 'updateAdminStatus',
              data: {
                adminId,
                status
              }
            });

            if (result.success) {
              // 更新本地管理员状态
              const updatedAdmins = this.data.admins.map(admin => {
                if (admin.adminId === adminId) {
                  return { ...admin, status };
                }
                return admin;
              });
              this.setData({ admins: updatedAdmins, filteredAdmins: updatedAdmins });
              
              wx.showToast({
                title: '状态更新成功',
                icon: 'success'
              });
            } else {
              wx.showToast({
                title: '状态更新失败',
                icon: 'none'
              });
            }
          } catch (error) {
            console.error('更新管理员状态失败:', error);
            wx.showToast({
              title: '操作失败',
              icon: 'none'
            });
          } finally {
            wx.hideLoading();
          }
        }
      }
    });
  },

  getRoleText(role, role_type) {
    // 根据role_type显示角色类型
    const roleTypeMap = {
      0: '超级管理员',
      1: '商家总管',
      2: '运营客服',
      3: '护理主管',
      4: '工作人员'
    };
    return roleTypeMap[role_type] || '未知角色';
  },

  getRoleClass(role_type) {
    // 根据role_type返回对应的样式类名
    const roleClassMap = {
      0: 'super',
      1: 'merchant',
      2: 'operator',
      3: 'nurse',
      4: 'staff'
    };
    return roleClassMap[role_type] || 'normal';
  },

  formatTime(timestamp) {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  },

  navigateToTab(e) {
    const url = e.currentTarget.dataset.url;
    wx.navigateTo({
      url
    });
  },


});