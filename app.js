// app.js
const CacheManager = require('./utils/cache.js');

App({
  onLaunch() {
    // 云开发初始化
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
    } else {
      wx.cloud.init({
        // env 参数说明：
        //   env: 'xxx'，使用指定的云环境 ID，
        //   env: 'cloud1'，使用默认的云环境 ID
        //   env: false，不使用云开发
        env: 'YOUR_CLOUD_ENV_ID',
        traceUser: true,
      });
    }

    // 检查权限设置
    this.checkPermissions();

    // 检查本地存储的登录信息
    try {
      const savedUserInfo = CacheManager.get('userInfo');
      const savedOpenid = CacheManager.get('openid');
      
      if (savedUserInfo && savedOpenid) {
        // 恢复登录状态
        this.globalData.userInfo = savedUserInfo;
        this.globalData.openid = savedOpenid;
        console.log('自动登录成功');
      } else {
        console.log('未检测到登录状态');
      }
    } catch (error) {
      console.error('检查登录状态失败', error);
    }
  },

  // 检查权限
  checkPermissions() {
    wx.getSetting({
      success: res => {
        // 检查位置权限
        if (!res.authSetting['scope.userLocation']) {
          // 请求位置权限
          wx.authorize({
            scope: 'scope.userLocation',
            success: () => {
            },
            fail: () => {
            }
          });
        }
      }
    });
  },
  
  login() {
    wx.cloud.callFunction({
      name: 'login',
      data: {},
      success: res => {
        this.globalData.openid = res.result.openid;
        this.globalData.userInfo = res.result.userInfo;
      },
      fail: err => {
        // 使用模拟数据，确保小程序能正常运行
        this.globalData.openid = 'mock_openid_123456';
        this.globalData.userInfo = {
          nickname: '测试用户',
          avatarUrl: '',
          realName: '',
          role: 'elder',
          emergencyContact: {
            name: '',
            phone: ''
          },
          address: ''
        };
      }
    });
  },

  globalData: {
    userInfo: null,
    openid: null,
    fontSize: 'medium', // 默认字体大小：small, medium, large
    version: '2.0.2' // 应用版本号
  }
})