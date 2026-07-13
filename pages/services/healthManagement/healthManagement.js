// pages/healthManagement/healthManagement.js
Page({
  data: {
    bloodPressure: '',
    bloodSugar: '',
    medications: [],
    healthRecords: [],
    showAddMedication: false,
    newMedication: {
      name: '',
      time: ''
    },
    fontSize: 'medium'
  },

  onLoad() {
    const app = getApp();
    
    this.getHealthRecords();
    this.getMedications();
    // 获取字体大小设置
    this.setData({
      fontSize: app.globalData.fontSize || 'medium'
    });
    
    // 启动实时刷新
    this.startRealTimeRefresh();
  },

  // 启动实时刷新
  startRealTimeRefresh() {
    // 每30秒刷新一次数据
    this.data.refreshInterval = setInterval(() => {
      this.refreshData();
    }, 30000);
  },

  // 刷新数据
  refreshData() {
    this.getHealthRecords();
    this.getMedications();
  },

  // 页面卸载时清除定时器
  onUnload() {
    if (this.data.refreshInterval) {
      clearInterval(this.data.refreshInterval);
    }
  },

  // 输入血压
  inputBloodPressure(e) {
    this.setData({
      bloodPressure: e.detail.value
    });
  },

  // 输入血糖
  inputBloodSugar(e) {
    this.setData({
      bloodSugar: e.detail.value
    });
  },

  // 提交健康数据
  submitHealthData() {
    const app = getApp();
    if (!app.globalData.userInfo) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      setTimeout(() => {
        wx.redirectTo({ url: '/pages/auth/auth' });
      }, 1000);
      return;
    }
    
    const { bloodPressure, bloodSugar } = this.data;
    
    if (!bloodPressure && !bloodSugar) {
      wx.showToast({ title: '请至少填写一项健康数据', icon: 'none' });
      return;
    }
    
    console.log('提交健康数据，elderId:', app.globalData.userInfo._id);
    console.log('健康数据:', { bloodPressure, bloodSugar });
    
    wx.cloud.callFunction({
      name: 'saveHealthData',
      data: {
        bloodPressure: bloodPressure,
        bloodSugar: bloodSugar,
        elderId: app.globalData.userInfo._id
      }
    }).then(res => {
      console.log('保存健康数据结果:', res);
      if (res.result && res.result.success) {
        wx.showToast({ title: '数据保存成功', icon: 'success' });
        // 重置表单
        this.setData({
          bloodPressure: '',
          bloodSugar: ''
        });
        // 刷新健康记录
        this.getHealthRecords();
      } else {
        console.log('保存健康数据失败:', res.result);
        wx.showToast({ title: '数据保存失败', icon: 'none' });
      }
    }).catch(err => {
      console.error('保存健康数据失败', err);
      wx.showToast({ title: '数据保存失败', icon: 'none' });
    });
  },
  


  // 获取健康记录
  getHealthRecords() {
    const app = getApp();
    if (!app.globalData.userInfo) {
      this.setData({ healthRecords: [] });
      return;
    }
    
    wx.cloud.callFunction({
      name: 'getHealthRecords',
      data: {}
    }).then(res => {
      if (res.result && res.result.success) {
        this.setData({ healthRecords: res.result.records });
      } else {
        this.setData({ healthRecords: [] });
      }
    }).catch(() => {
      this.setData({ healthRecords: [] });
    });
  },

  // 获取用药列表
  getMedications() {
    const app = getApp();
    if (!app.globalData.userInfo) {
      this.setData({ medications: [] });
      return;
    }
    
    wx.cloud.callFunction({
      name: 'getMedications',
      data: {}
    }).then(res => {
      if (res.result && res.result.success) {
        this.setData({ medications: res.result.medications });
      } else {
        this.setData({ medications: [] });
      }
    }).catch(() => {
      this.setData({ medications: [] });
    });
  },

  // 切换用药提醒
  toggleMedicationReminder(e) {
    const app = getApp();
    if (!app.globalData.userInfo) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      setTimeout(() => {
        wx.redirectTo({ url: '/pages/auth/auth' });
      }, 1000);
      return;
    }
    
    const medicationId = e.currentTarget.dataset.id;
    const medication = this.data.medications.find(med => med._id === medicationId);
    
    wx.cloud.callFunction({
      name: 'updateMedicationReminder',
      data: {
        medicationId: medicationId,
        isReminder: !medication.isReminder
      }
    }).then(res => {
      if (res.result && res.result.success) {
        // 更新本地数据
        const medications = this.data.medications.map(med => {
          if (med._id === medicationId) {
            return { ...med, isReminder: !med.isReminder };
          }
          return med;
        });
        this.setData({ medications });
      }
    }).catch(() => {
    });
  },

  // 显示添加用药表单
  showAddMedicationForm() {
    this.setData({ showAddMedication: true });
  },

  // 隐藏添加用药表单
  hideAddMedicationForm() {
    this.setData({ showAddMedication: false });
  },

  // 输入新药名称
  inputMedicationName(e) {
    this.setData({
      'newMedication.name': e.detail.value
    });
  },

  // 输入新药时间
  inputMedicationTime(e) {
    this.setData({
      'newMedication.time': e.detail.value
    });
  },

  // 添加新药
  addMedication() {
    const app = getApp();
    if (!app.globalData.userInfo) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      setTimeout(() => {
        wx.redirectTo({ url: '/pages/auth/auth' });
      }, 1000);
      return;
    }
    
    const { name, time } = this.data.newMedication;
    
    if (!name || !time) {
      wx.showToast({ title: '请填写完整的用药信息', icon: 'none' });
      return;
    }
    
    wx.cloud.callFunction({
      name: 'addMedication',
      data: {
        name: name,
        time: time,
        isReminder: true
      }
    }).then(res => {
      if (res.result && res.result.success) {
        this.setData({
          showAddMedication: false,
          newMedication: { name: '', time: '' }
        });
        // 刷新用药列表
        this.getMedications();
        wx.showToast({ title: '用药添加成功', icon: 'success' });
      } else {
        wx.showToast({ title: '用药添加失败', icon: 'none' });
      }
    }).catch(() => {
      wx.showToast({ title: '用药添加失败', icon: 'none' });
    });
  },

  // 删除用药
  deleteMedication(e) {
    const app = getApp();
    if (!app.globalData.userInfo) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      setTimeout(() => {
        wx.redirectTo({ url: '/pages/auth/auth' });
      }, 1000);
      return;
    }
    
    const medicationId = e.currentTarget.dataset.id;
    
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个用药记录吗？',
      success: (res) => {
        if (res.confirm) {
          wx.cloud.callFunction({
            name: 'deleteMedication',
            data: {
              medicationId: medicationId
            }
          }).then(res => {
            if (res.result && res.result.success) {
              // 刷新用药列表
              this.getMedications();
              wx.showToast({ title: '用药删除成功', icon: 'success' });
            } else {
              wx.showToast({ title: '用药删除失败', icon: 'none' });
            }
          }).catch(() => {
            wx.showToast({ title: '用药删除失败', icon: 'none' });
          });
        }
      }
    });
  },

  // 设置用药提醒
  setMedicationReminder(medication) {
    // 这里可以使用微信的本地提醒功能
    const reminderTime = medication.time;
    // 解析时间并设置提醒
    wx.showToast({ title: '提醒设置成功', icon: 'success' });
  },

  // 页面显示时更新字体大小设置和 tabBar 选中状态
  onShow() {
    const app = getApp();
    this.setData({
      fontSize: app.globalData.fontSize || 'medium'
    });
    
    // 更新 tabBar 选中状态
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 2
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