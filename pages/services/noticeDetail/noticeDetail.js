// pages/services/noticeDetail/noticeDetail.js
Page({
  data: {
    title: '',
    detail: {},
    fontSize: 'medium'
  },

  onLoad(options) {
    console.log('noticeDetail onLoad options:', options);
    const { id, title, type } = options;
    
    this.setData({
      title: title || (type === 'news' ? '新闻详情' : '公告详情')
    });
    
    // 获取详细内容
    this.getDetail(id, type);
    
    // 设置字体大小
    const app = getApp();
    this.setData({
      fontSize: app.globalData.fontSize || 'medium'
    });
  },

  getDetail(id, type) {
    wx.showLoading({ title: '加载中...' });
    
    console.log('getDetail called with id:', id, 'type:', type);
    
    // 尝试从云函数获取详情
    wx.cloud.callFunction({
      name: 'getNoticeById',
      data: {
        noticeId: id,
        type: type
      }
    }).then(res => {
      wx.hideLoading();
      console.log('getNoticeById response:', res);
      
      if (res.result && res.result.success) {
        this.setData({ detail: res.result.notice });
      } else {
        // 如果云函数调用失败，尝试从前一个页面获取数据
        if (type === 'news') {
          // 从缓存或原页面数据中获取新闻详情
          const pages = getCurrentPages();
          const prevPage = pages[pages.length - 2];
          if (prevPage && prevPage.data.news) {
            const news = prevPage.data.news.find(n => n.id === id);
            if (news) {
              this.setData({ detail: news });
            } else {
              wx.showToast({ title: '新闻不存在', icon: 'none' });
            }
          } else {
            wx.showToast({ title: '新闻不存在', icon: 'none' });
          }
        } else {
          // 从缓存或原页面数据中获取公告详情
          const pages = getCurrentPages();
          const prevPage = pages[pages.length - 2];
          if (prevPage && prevPage.data.notices) {
            const notice = prevPage.data.notices.find(n => n.id === id);
            if (notice) {
              this.setData({ detail: notice });
            } else {
              wx.showToast({ title: '公告不存在', icon: 'none' });
            }
          } else {
            wx.showToast({ title: '公告不存在', icon: 'none' });
          }
        }
      }
    }).catch(error => {
      wx.hideLoading();
      console.error('获取详情失败:', error);
      
      // 如果云函数调用失败，尝试从前一个页面获取数据
      if (type === 'news') {
        // 从缓存或原页面数据中获取新闻详情
        const pages = getCurrentPages();
        const prevPage = pages[pages.length - 2];
        if (prevPage && prevPage.data.news) {
          const news = prevPage.data.news.find(n => n.id === id);
          if (news) {
            this.setData({ detail: news });
          } else {
            wx.showToast({ title: '新闻不存在', icon: 'none' });
          }
        } else {
          wx.showToast({ title: '新闻不存在', icon: 'none' });
        }
      } else {
        // 从缓存或原页面数据中获取公告详情
        const pages = getCurrentPages();
        const prevPage = pages[pages.length - 2];
        if (prevPage && prevPage.data.notices) {
          const notice = prevPage.data.notices.find(n => n.id === id);
          if (notice) {
            this.setData({ detail: notice });
          } else {
            wx.showToast({ title: '公告不存在', icon: 'none' });
          }
        } else {
          wx.showToast({ title: '公告不存在', icon: 'none' });
        }
      }
    });
  },

  // 返回上一页
  goBack() {
    wx.navigateBack();
  },

  onShow() {
    const app = getApp();
    this.setData({
      fontSize: app.globalData.fontSize || 'medium'
    });
  }
});