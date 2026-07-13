// 用户详情页面
Page({
  data: {
    userId: '',
    userInfo: null,
    loading: true,
    showMedicalRecordEdit: false,
    tempMedicalRecord: ''
  },

  onLoad(options) {
    this.checkLoginStatus();
    const { userId } = options;
    if (userId) {
      this.setData({ userId });
      this.fetchUserDetails(userId);
    } else {
      wx.showToast({
        title: '用户ID不能为空',
        icon: 'none'
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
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

  async fetchUserDetails(userId) {
    if (!this.checkLoginStatus()) return;
    
    try {
      this.setData({ loading: true });
      
      // 调用云函数获取用户详情
      const { result } = await wx.cloud.callFunction({
        name: 'getUserInfo',
        data: {
          userId
        }
      });
      
      if (result.success) {
        this.setData({ userInfo: result.userInfo });
      } else {
        wx.showToast({
          title: '获取用户详情失败',
          icon: 'none'
        });
      }
    } catch (error) {
      console.error('获取用户详情失败:', error);
      wx.showToast({
        title: '获取用户详情失败',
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

  onBackTap() {
    wx.navigateBack();
  },

  // 显示病历编辑表单
  showMedicalRecordEdit() {
    this.setData({
      tempMedicalRecord: this.data.userInfo ? this.data.userInfo.medicalRecord || '' : '',
      showMedicalRecordEdit: true
    });
  },

  // 隐藏病历编辑表单
  hideMedicalRecordEdit() {
    this.setData({ showMedicalRecordEdit: false });
  },

  // 输入病历信息
  inputMedicalRecord(e) {
    this.setData({ tempMedicalRecord: e.detail.value });
  },

  // 保存病历信息
  saveMedicalRecord() {
    if (!this.checkLoginStatus()) return;
    
    const { tempMedicalRecord, userId, userInfo } = this.data;
    
    wx.cloud.callFunction({
      name: 'updateUserInfo',
      data: {
        userId: userId,
        medicalRecord: tempMedicalRecord
      }
    }).then(res => {
      if (res.result && res.result.success) {
        wx.showToast({ title: '保存成功', icon: 'success' });
        // 只有当userInfo不为null时才更新本地数据
        if (userInfo) {
          this.setData({
            'userInfo.medicalRecord': tempMedicalRecord,
            showMedicalRecordEdit: false
          });
        } else {
          // 如果userInfo为null，直接隐藏编辑表单
          this.setData({ showMedicalRecordEdit: false });
        }
      } else {
        wx.showToast({ title: '保存失败', icon: 'none' });
      }
    }).catch(() => {
      wx.showToast({ title: '保存失败', icon: 'none' });
    });
  }
});
