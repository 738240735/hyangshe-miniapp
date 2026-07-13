// pages/admin/admin-logs/admin-logs.js
Page({
  data: {
    logs: [],
    filteredLogs: [],
    loading: true,
    searchValue: '',
    typeFilter: 'all',
    currentPage: 1,
    pageSize: 10,
    totalPages: 1,
    adminId: ''
  },

  onLoad(options) {
    this.checkLoginStatus();
    this.setData({
      adminId: options.adminId || ''
    });
    this.fetchLogs();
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
    return true;
  },

  async fetchLogs() {
    if (!this.checkLoginStatus()) return;

    console.log('fetchLogs called with type:', this.data.typeFilter);

    try {
      const { result } = await wx.cloud.callFunction({
        name: 'getAdminLogs',
        data: {
          adminId: this.data.adminId,
          page: this.data.currentPage,
          pageSize: this.data.pageSize,
          type: this.data.typeFilter === 'all' ? '' : this.data.typeFilter
        }
      });

      console.log('fetchLogs result:', result);

      if (result.success) {
        console.log('Logs received:', result.logs);
        this.setData({
          logs: result.logs,
          filteredLogs: result.logs,
          totalPages: Math.ceil(result.total / this.data.pageSize),
          loading: false
        });
      } else {
        wx.showToast({
          title: '获取操作日志失败',
          icon: 'none'
        });
        this.setData({ loading: false });
      }
    } catch (error) {
      console.error('获取操作日志失败:', error);
      wx.showToast({
        title: '获取操作日志失败',
        icon: 'none'
      });
      this.setData({ loading: false });
    }
  },

  handleSearch(e) {
    const searchValue = e.detail.value;
    this.setData({ searchValue });
    this.filterLogs();
  },

  clearSearch() {
    this.setData({ searchValue: '' });
    this.filterLogs();
  },

  handleTypeFilter(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ typeFilter: type, currentPage: 1 });
    this.fetchLogs();
  },

  filterLogs() {
    const { logs, searchValue } = this.data;
    const filteredLogs = logs.filter(log => {
      const matchesSearch = !searchValue || 
        log.action.includes(searchValue) ||
        log.detail.includes(searchValue);
      return matchesSearch;
    });
    this.setData({ filteredLogs });
  },

  handlePrevPage() {
    if (this.data.currentPage > 1) {
      this.setData({ currentPage: this.data.currentPage - 1 });
      this.fetchLogs();
    }
  },

  handleNextPage() {
    if (this.data.currentPage < this.data.totalPages) {
      this.setData({ currentPage: this.data.currentPage + 1 });
      this.fetchLogs();
    }
  },

  getTypeText(type) {
    const typeMap = {
      'login': '登录',
      'operation': '操作'
    };
    return typeMap[type] || type;
  },

  getTypeClass(type) {
    return type;
  },

  formatTime(timestamp) {
    if (!timestamp) return '';
    // 处理不同格式的时间戳
    let date;
    if (typeof timestamp === 'string') {
      date = new Date(timestamp);
    } else if (timestamp._seconds) {
      // 处理Firebase时间戳格式
      date = new Date(timestamp._seconds * 1000);
    } else {
      date = new Date(timestamp);
    }
    return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}:${date.getSeconds().toString().padStart(2, '0')}`;
  },

  navigateBack() {
    wx.navigateBack();
  }
});