// pages/agreement/agreement.js
Page({
  data: {
    type: 'user', // 默认显示用户协议
    title: '用户协议'
  },

  onLoad(options) {
    // 接收参数，判断显示哪种协议
    if (options && options.type) {
      this.setData({
        type: options.type,
        title: options.type === 'user' ? '用户协议' : '隐私协议'
      });
    }
  },

  // 返回上一页
  goBack() {
    wx.navigateBack({
      delta: 1
    });
  },

  onReady() {
    // 页面渲染完成
  },

  onShow() {
    // 页面显示
  },

  onHide() {
    // 页面隐藏
  },

  onUnload() {
    // 页面卸载
  }
});