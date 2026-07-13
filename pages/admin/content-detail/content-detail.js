// pages/admin/content-detail/content-detail.js
Page({
  data: {
    content: null,
    loading: true,
    participantCount: 0,
    participants: [],
    showParticipants: false
  },

  onLoad(options) {
    this.checkLoginStatus();
    const contentId = options.contentId;
    if (contentId) {
      this.fetchContentDetail(contentId);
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
    return true;
  },

  async fetchContentDetail(contentId) {
    if (!this.checkLoginStatus()) return;
    
    try {
      const { result } = await wx.cloud.callFunction({
        name: 'getContentById',
        data: {
          contentId
        }
      });

      if (result.success && result.data) {
        const content = result.data;
        this.setData({ content });
      }
    } catch (error) {
      console.error('获取内容详情失败:', error);
      wx.showToast({
        title: '获取内容详情失败',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  formatTime(timestamp) {
    if (!timestamp) return '未知';
    const date = new Date(timestamp);
    return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  },

  getTypeText(type) {
    const typeMap = {
      'announcement': '公告',
      'news': '新闻'
    };
    return typeMap[type] || type;
  },

  navigateBack() {
    wx.navigateBack();
  }
});