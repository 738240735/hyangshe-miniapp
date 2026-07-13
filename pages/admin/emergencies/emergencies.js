// pages/admin/emergencies/emergencies.js
Page({
  data: {
    helps: [],
    filteredHelps: [],
    loading: false,
    searchValue: '',
    statusFilter: 'all',
    page: 1,
    size: 20,
    hasMore: true,
    currentTab: 'emergencies',
    activeTab: 'emergencies',
    adminInfo: {}
  },

  onLoad() {
    // 隐藏全局tabBar
    wx.hideTabBar();
    this.checkLoginStatus();
    this.fetchHelps();
  },

  onShow() {
    // 隐藏全局tabBar
    wx.hideTabBar();
    if (this.data.helps.length === 0 && !this.data.loading) {
      this.fetchHelps();
    }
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
      this.setData({ adminInfo: adminInfo });
      
      if (!adminInfo.permissions || !adminInfo.permissions.includes('emergencies')) {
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
      wx.redirectTo({
        url: '../login/login'
      });
      return false;
    }
    
    return true;
  },

  async fetchHelps(refresh = false) {
    if (!this.checkLoginStatus()) return;

    this.setData({ loading: true });
    if (refresh) {
      this.setData({ page: 1, hasMore: true });
    }

    try {
      const { result } = await wx.cloud.callFunction({
        name: 'getEmergencies',
        data: {
          page: refresh ? 1 : this.data.page,
          size: this.data.size,
          status: this.data.statusFilter === 'all' ? '' : this.data.statusFilter
        }
      });

      const newHelps = result.emergencies || [];
      // 确保每个紧急求助都有必要的字段
      const processedHelps = newHelps.map(help => ({
        ...help,
        helpId: help._id,
        status: help.status || 'pending', // 默认状态为待处理
        userInfo: help.userInfo || { nickName: '未设置昵称' }
      }));
      const updatedHelps = refresh ? processedHelps : [...this.data.helps, ...processedHelps];

      this.setData({
        helps: updatedHelps,
        loading: false,
        hasMore: newHelps.length === this.data.size,
        page: refresh ? 2 : this.data.page + 1
      });
      
      // 应用筛选逻辑
      this.filterHelps();
    } catch (error) {
      console.error('获取紧急求助信息失败:', error);
      wx.showToast({
        title: '获取紧急求助信息失败',
        icon: 'none'
      });
      this.setData({ loading: false });
    }
  },

  handleSearch(e) {
    const searchValue = e.detail.value;
    this.setData({ searchValue });
    this.filterHelps();
  },

  clearSearch() {
    this.setData({ searchValue: '' });
    this.filterHelps();
  },

  handleStatusFilter(e) {
    const statusFilter = e.currentTarget.dataset.status;
    this.setData({ statusFilter, searchValue: '' });
    this.fetchHelps(true);
  },

  filterHelps() {
    const { helps, searchValue, statusFilter } = this.data;
    const filteredHelps = helps.filter(help => {
      // 状态筛选
      const matchesStatus = statusFilter === 'all' || help.status === statusFilter;
      // 搜索筛选
      const matchesSearch = !searchValue || 
        (help.helpId && help.helpId.includes(searchValue)) ||
        (help.userId && help.userId.includes(searchValue)) ||
        (help.content && help.content.includes(searchValue)) ||
        (help.userInfo && help.userInfo.nickName && help.userInfo.nickName.includes(searchValue));
      return matchesStatus && matchesSearch;
    });
    this.setData({ filteredHelps });
  },

  async handleUpdateStatus(e) {
    const { help_id, status } = e.currentTarget.dataset;
    
    wx.showModal({
      title: '确认操作',
      content: `确定要将紧急求助状态更新为${this.getStatusText(status)}吗？`,
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '处理中...' });
          try {
            // 这里应该调用更新紧急求助状态的云函数
            // 假设云函数名为updateEmergencyStatus
            const { result } = await wx.cloud.callFunction({
              name: 'updateEmergencyStatus',
              data: {
                emergencyId: help_id,
                status
              }
            });

            if (result.success) {
              // 更新本地求助状态
              const updatedHelps = this.data.helps.map(help => {
                if (help.helpId === help_id) {
                  return { ...help, status };
                }
                return help;
              });
              
              this.setData({ helps: updatedHelps });
              // 重新应用筛选逻辑
              this.filterHelps();
              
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
            console.error('更新紧急求助状态失败:', error);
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

  getStatusText(status) {
    const statusMap = {
      'pending': '待响应',
      'responded': '已响应',
      'resolved': '已解决',
      'processing': '处理中',
      'completed': '已完成'
    };
    return statusMap[status] || status;
  },

  getStatusClass(status) {
    return status;
  },

  formatTime(timestamp) {
    if (!timestamp) return '未知';
    const date = new Date(timestamp);
    return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.fetchHelps();
    }
  },

  onPullDownRefresh() {
    this.fetchHelps(true);
    wx.stopPullDownRefresh();
  },

  navigateToTab(e) {
    const url = e.currentTarget.dataset.url;
    wx.navigateTo({
      url
    });
  },

  // 处理导航栏切换
  handleTabChange(e) {
    const tab = e.detail.tab;
    this.setData({ activeTab: tab });
  },


  // 复制文本功能
  copyText(e) {
    const text = e.currentTarget.dataset.text;
    if (text) {
      wx.setClipboardData({
        data: text,
        success: function(res) {
          wx.showToast({
            title: '复制成功',
            icon: 'success',
            duration: 1000
          });
        },
        fail: function(res) {
          wx.showToast({
            title: '复制失败',
            icon: 'none',
            duration: 1000
          });
        }
      });
    }
  }
});