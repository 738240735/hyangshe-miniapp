// components/custom-navbar/custom-navbar.js
Component({
  options: {
    multipleSlots: true // 启用多插槽
  },
  properties: {
    title: {
      type: String,
      value: ''
    },
    showBack: {
      type: Boolean,
      value: true
    },
    backgroundColor: {
      type: String,
      value: '#4CAF50'
    },
    titleColor: {
      type: String,
      value: '#ffffff'
    },
    titleSize: {
      type: Number,
      value: 17
    }
  },
  data: {
    navbarHeight: 0,
    menuButtonHeight: 0,
    statusBarHeight: 0
  },
  lifetimes: {
    attached() {
      this.calculateNavbarHeight();
    }
  },
  methods: {
    calculateNavbarHeight() {
      // 获取系统信息
      const systemInfo = wx.getSystemInfoSync();
      const statusBarHeight = systemInfo.statusBarHeight;
      
      // 获取胶囊按钮位置和大小
      const menuButtonInfo = wx.getMenuButtonBoundingClientRect();
      
      if (menuButtonInfo) {
        // 计算导航栏高度
        const menuButtonHeight = menuButtonInfo.height;
        const navbarHeight = statusBarHeight + menuButtonHeight + 8; // 8px 上下边距
        
        this.setData({
          statusBarHeight,
          menuButtonHeight,
          navbarHeight
        });
      }
    },
    handleBack() {
      wx.navigateBack({
        delta: 1
      });
    }
  }
})