Page({
  data: {
    activeTab: 'notice',
    notices: [],
    news: [],
    fontSize: 'medium',
    userInfo: null
  },

  onLoad() {
    try {
      const app = getApp();
      
      this.getNotices();
      this.setData({
        fontSize: app.globalData.fontSize || 'medium',
        userInfo: app.globalData.userInfo
      });
      
      this.syncInterval = setInterval(() => {
        this.refreshData();
      }, 30000);
    } catch (error) {
      console.error('onLoad error:', error);
      wx.showToast({ title: '页面加载失败', icon: 'none' });
    }
  },

  onUnload() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
    }
  },




  
  getNotices() {
    const app = getApp();
    
    // 检查用户是否登录
    if (!app.globalData.userInfo) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      this.setData({ notices: [] });
      if (this.getNoticesCallback) {
        this.getNoticesCallback();
      }
      return;
    }
    
    if (!wx.cloud) {
      wx.showToast({ title: '云开发未初始化', icon: 'none' });
      this.getNoticesFromLocal();
      if (this.getNoticesCallback) {
        this.getNoticesCallback();
      }
      return;
    }
    
    wx.cloud.callFunction({
      name: 'getNotices',
      data: {}
    }).then(res => {
      
      if (res.result) {
        if (res.result.success) {
          const formattedNotices = res.result.notices.map(notice => {
            const date = new Date(notice.createdAt);
            return {
              id: notice._id,
              title: notice.title,
              content: notice.content,
              date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
              author: notice.author || '社区管理处'
            };
          });
          this.setData({ notices: formattedNotices });
          this.saveNoticesToLocal(res.result.notices);
        } else {
          this.getNoticesFromLocal();
        }
      } else {
        this.getNoticesFromLocal();
      }
      
      if (this.getNoticesCallback) {
        this.getNoticesCallback();
      }
    }).catch(err => {
      this.getNoticesFromLocal();
      if (this.getNoticesCallback) {
        this.getNoticesCallback();
      }
    });
  },
  
  saveNoticesToLocal(notices) {
    try {
      wx.setStorage({
        key: 'notices',
        data: notices
      });
    } catch (error) {
    }
  },
  
  getNoticesFromLocal() {
    try {
      wx.getStorage({
        key: 'notices',
        success: (res) => {
          const formattedNotices = res.data.map(notice => {
            const date = new Date(notice.createdAt);
            return {
              id: notice._id,
              title: notice.title,
              content: notice.content,
              date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
              author: notice.author || '社区管理处'
            };
          });
          this.setData({ notices: formattedNotices });
          if (this.getNoticesCallback) {
            this.getNoticesCallback();
          }
        },
        fail: () => {
          const mockNotices = [
            {
              id: 1,
              title: '社区停水通知',
              content: '因管道维修，本社区将于明天上午9:00-12:00停水，请各位居民提前做好储水准备。',
              date: '2026-02-07',
              author: '社区管理处'
            },
            {
              id: 2,
              title: '春季健康讲座',
              content: '本周末将举办春季健康讲座，邀请专业医生讲解老年人春季养生知识，欢迎参加。',
              date: '2026-02-05',
              author: '社区管理处'
            }
          ];
          this.setData({ notices: mockNotices });
          
          this.saveNoticesToLocal(mockNotices.map(notice => ({
            _id: notice.id.toString(),
            title: notice.title,
            content: notice.content,
            createdAt: new Date(),
            author: notice.author,
            status: 'published'
          })));
          if (this.getNoticesCallback) {
            this.getNoticesCallback();
          }
        }
      });
    } catch (error) {
      const mockNotices = [
        {
          id: 1,
          title: '社区停水通知',
          content: '因管道维修，本社区将于明天上午9:00-12:00停水，请各位居民提前做好储水准备。',
          date: '2026-02-07',
          author: '社区管理处'
        },
        {
          id: 2,
          title: '春季健康讲座',
          content: '本周末将举办春季健康讲座，邀请专业医生讲解老年人春季养生知识，欢迎参加。',
          date: '2026-02-05',
          author: '社区管理处'
        }
      ];
      this.setData({ notices: mockNotices });
      if (this.getNoticesCallback) {
        this.getNoticesCallback();
      }
    }
  },
  
  syncNotices() {
    this.getNotices();
  },

  refreshData() {
    try {
      if (this.data.activeTab === 'notice') {
        this.getNotices();
      } else if (this.data.activeTab === 'news') {
        this.getNews();
      }
    } catch (error) {
      console.error('刷新数据失败:', error);
    }
  },

  switchTab(e) {
    this.setData({
      activeTab: e.currentTarget.dataset.tab
    });
    
    const app = getApp();
    if (e.currentTarget.dataset.tab === 'notice') {
      this.getNotices();
    } else if (e.currentTarget.dataset.tab === 'news') {
      this.getNews();
    }
  },

  getNews() {
    const app = getApp();
    
    // 检查用户是否登录
    if (!app.globalData.userInfo) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      this.setData({ news: [] });
      if (this.getNewsCallback) {
        this.getNewsCallback();
      }
      return;
    }
    
    if (!wx.cloud) {
      wx.showToast({ title: '云开发未初始化', icon: 'none' });
      if (this.getNewsCallback) {
        this.getNewsCallback();
      }
      return;
    }
    
    wx.cloud.callFunction({
      name: 'getNews',
      data: {}
    }).then(res => {
      
      if (res.result && res.result.success) {
        const formattedNews = res.result.news.map(news => {
          const date = new Date(news.createdAt);
          return {
            id: news._id,
            title: news.title,
            content: news.content,
            date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
            author: news.author || '社区管理处'
          };
        });
        this.setData({ news: formattedNews });
      } else {
        this.setData({ news: [] });
      }
      
      if (this.getNewsCallback) {
        this.getNewsCallback();
      }
    }).catch(() => {
      this.setData({ news: [] });
      if (this.getNewsCallback) {
        this.getNewsCallback();
      }
    });
  },

  viewNoticeDetail(e) {
    const noticeId = e.currentTarget.dataset.id;
    const notice = this.data.notices.find(n => n.id === noticeId);
    if (notice) {
      wx.navigateTo({
        url: `../noticeDetail/noticeDetail?id=${noticeId}&title=${notice.title}`
      });
    } else {
      wx.showToast({ title: '公告不存在', icon: 'none' });
    }
  },

  viewNewsDetail(e) {
    const newsId = e.currentTarget.dataset.id;
    const news = this.data.news.find(n => n.id === newsId);
    if (news) {
      wx.navigateTo({
        url: `../noticeDetail/noticeDetail?id=${newsId}&title=${news.title}&type=news`
      });
    } else {
      wx.showToast({ title: '新闻不存在', icon: 'none' });
    }
  },

  

  onShow() {
    const app = getApp();
    this.setData({
      fontSize: app.globalData.fontSize || 'medium',
      userInfo: app.globalData.userInfo
    });
    
    // 更新 tabBar 选中状态
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 3
      });
    }
  },

  // 下拉刷新处理
  onPullDownRefresh() {
    this.refreshData();
    // 停止下拉刷新动画
    setTimeout(() => {
      wx.stopPullDownRefresh();
    }, 1000);
  }
})