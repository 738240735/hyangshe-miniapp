// pages/admin/sub-admins/sub-admins.js
Page({
  data: {
    subAdmins: [],
    filteredSubAdmins: [],
    searchValue: '',
    loading: false,
    activeTab: 'sub-admins',
    adminInfo: null
  },

  onLoad(options) {
    // 隐藏全局tabBar
    wx.hideTabBar();
    this.checkLoginStatus();
    this.loadSubAdmins();
  },

  onShow() {
    // 隐藏全局tabBar
    wx.hideTabBar();
    this.checkLoginStatus();
    this.loadSubAdmins();
  },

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
    
    // 检查权限
    try {
      const adminInfo = JSON.parse(adminInfoStr);
      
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
        // 保存更新后的adminInfo到localStorage
        wx.setStorageSync('adminInfo', JSON.stringify(adminInfo));
      }
      
      this.setData({
        adminInfo: adminInfo
      });
      
      if (!adminInfo.permissions.includes('sub-admins')) {
        wx.showToast({
          title: '权限不足',
          icon: 'none'
        });
        wx.redirectTo({
          url: '../dashboard/dashboard'
        });
        return false;
      }
    } catch (error) {
      console.error('解析管理员信息失败:', error);
      // 解析失败，跳转到登录页
      wx.redirectTo({
        url: '../login/login'
      });
      return false;
    }
    
    return true;
  },

  // 加载子管理员列表
  loadSubAdmins() {
    if (!this.checkLoginStatus()) return;
    const that = this;
    that.setData({ loading: true });

    wx.cloud.callFunction({
      name: 'getAdmins',
      success: function (res) {
        if (res.result && res.result.success) {
          // 过滤出所有非超级管理员（role_type !== 0）
          const subAdmins = res.result.admins.filter(admin => admin.role_type !== 0);
          that.setData({
            subAdmins: subAdmins,
            filteredSubAdmins: subAdmins
          });
        } else {
          wx.showToast({
            title: '加载失败',
            icon: 'none'
          });
        }
      },
      fail: function (err) {
        console.error('获取管理员列表失败:', err);
        wx.showToast({
          title: '加载失败',
          icon: 'none'
        });
      },
      complete: function () {
        that.setData({ loading: false });
      }
    });
  },

  // 搜索子管理员
  handleSearch(e) {
    const searchValue = e.detail.value;
    this.setData({ searchValue: searchValue });

    if (searchValue) {
      const filtered = this.data.subAdmins.filter(admin => 
        admin.username.toLowerCase().includes(searchValue.toLowerCase())
      );
      this.setData({ filteredSubAdmins: filtered });
    } else {
      this.setData({ filteredSubAdmins: this.data.subAdmins });
    }
  },

  // 清除搜索
  clearSearch() {
    this.setData({
      searchValue: '',
      filteredSubAdmins: this.data.subAdmins
    });
  },

  // 添加子管理员
  handleAddSubAdmin() {
    wx.navigateTo({
      url: '../admin-edit/admin-edit?type=sub'
    });
  },

  // 编辑子管理员
  handleEditSubAdmin(e) {
    const adminId = e.currentTarget.dataset.adminId;
    wx.navigateTo({
      url: '../admin-edit/admin-edit?type=sub&adminId=' + adminId
    });
  },

  // 查看操作日志
  handleViewLogs(e) {
    console.log('handleViewLogs called:', e);
    const adminId = e.currentTarget.dataset.adminId;
    console.log('adminId:', adminId);
    wx.showToast({
      title: '查看操作日志: ' + adminId,
      icon: 'none'
    });
    wx.navigateTo({
      url: '../admin-logs/admin-logs?adminId=' + adminId,
      success: function(res) {
        console.log('navigateTo success:', res);
      },
      fail: function(err) {
        console.log('navigateTo fail:', err);
        wx.showToast({
          title: '跳转失败: ' + err.errMsg,
          icon: 'none'
        });
      }
    });
  },



  // 删除子管理员
  handleDeleteSubAdmin(e) {
    const adminId = e.currentTarget.dataset.adminId;
    const that = this;

    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个子管理员吗？',
      success: function (res) {
        if (res.confirm) {
          wx.cloud.callFunction({
            name: 'deleteAdmin',
            data: {
              adminId: adminId
            },
            success: function (res) {
              if (res.result && res.result.success) {
                wx.showToast({
                  title: '删除成功',
                  icon: 'success'
                });
                that.loadSubAdmins();
              } else {
                wx.showToast({
                  title: '删除失败',
                  icon: 'none'
                });
              }
            },
            fail: function (err) {
              console.error('删除管理员失败:', err);
              wx.showToast({
                title: '删除失败',
                icon: 'none'
              });
            }
          });
        }
      }
    });
  },

  // 切换子管理员状态
  handleToggleStatus(e) {
    const adminId = e.currentTarget.dataset.adminId;
    const newStatus = e.currentTarget.dataset.status;
    const that = this;

    wx.cloud.callFunction({
      name: 'updateAdmin',
      data: {
        adminId: adminId,
        status: newStatus
      },
      success: function (res) {
        if (res.result && res.result.success) {
          wx.showToast({
            title: '状态更新成功',
            icon: 'success'
          });
          that.loadSubAdmins();
        } else {
          wx.showToast({
            title: '状态更新失败',
            icon: 'none'
          });
        }
      },
      fail: function (err) {
        console.error('更新管理员状态失败:', err);
        wx.showToast({
          title: '状态更新失败',
          icon: 'none'
        });
      }
    });
  },

  // 格式化时间
  formatTime: function (time) {
    if (!time) return '';
    const date = new Date(time);
    return date.toLocaleString();
  },

  // 处理导航栏切换
  handleTabChange(e) {
    const tab = e.detail.tab;
    this.setData({ activeTab: tab });
  },

});