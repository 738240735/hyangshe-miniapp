// components/family-tab-bar/family-tab-bar.js
Component({
  /**
   * 组件的属性列表
   */
  properties: {
    activeTab: {
      type: String,
      value: 'home'
    }
  },

  /**
   * 组件的初始数据
   */
  data: {

  },

  /**
   * 组件的方法列表
   */
  methods: {
    gotoHome() {
      wx.navigateTo({
        url: '/pages/family/familyIndex/familyIndex'
      });
    },
    
    gotoProfile() {
      wx.navigateTo({
        url: '/pages/family/familyProfile/familyProfile'
      });
    }
  }
})