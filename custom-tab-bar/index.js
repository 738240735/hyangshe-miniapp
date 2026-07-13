// custom-tab-bar/index.js
Component({
  data: {
    selected: 0,
    color: '#999',
    selectedColor: '#4CAF50',
    list: [
      {
        pagePath: '/pages/index/index',
        text: '首页',
        icon: '🏠'
      },
      {
        pagePath: '/pages/services/lifeService/lifeService',
        text: '生活服务',
        icon: '🛒'
      },
      {
        pagePath: '/pages/services/healthManagement/healthManagement',
        text: '健康管理',
        icon: '💊'
      },
      {
        pagePath: '/pages/services/community/community',
        text: '社区互动',
        icon: '👥'
      },
      {
        pagePath: '/pages/profile/profile',
        text: '我的',
        icon: '👤'
      }
    ]
  },
  attached() {
    // 确保组件正确初始化
    console.log('Custom tab-bar attached')
  },
  methods: {
    switchTab(e) {
      try {
        const data = e.currentTarget.dataset
        const url = data.path
        const index = data.index
        console.log('Switching to tab:', url, 'index:', index)
        
        // 先更新选中状态
        this.setData({
          selected: index
        })
        
        wx.switchTab({
          url: url,
          success: function(res) {
            console.log('Switch tab success:', res)
          },
          fail: function(err) {
            console.error('Switch tab failed:', err)
            wx.showToast({ title: '切换页面失败', icon: 'none' })
          }
        })
      } catch (error) {
        console.error('Switch tab error:', error)
        wx.showToast({ title: '操作失败', icon: 'none' })
      }
    },
    getTabIcon(index, isSelected) {
      // 返回对应的图标表情
      const icons = ['🏠', '🛒', '💊', '👥', '👤']
      return icons[index] || '📱'
    }
  }
})