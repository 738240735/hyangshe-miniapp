// pages/familyHealth/familyHealth.js
Page({
  data: {
    elderInfo: null,
    healthRecords: [],
    medications: [],
    isLoading: true,
    selectedTab: 'records',
    showMedicalRecordEdit: false,
    tempMedicalRecord: '',
    refreshInterval: null,
    animations: {
      records: false,
      medications: false,
      medicalRecord: false
    },
    // 图表配置
    ec: {
      lazyLoad: true
    }
  },
  // 图表实例
  chart: null,

  onLoad() {
    console.log('familyHealth onLoad');
    this.checkLoginStatus();
  },

  onShow() {
    console.log('familyHealth onShow');
    if (this.data.elderInfo) {
      this.loadElderData();
    }
    this.startAutoRefresh();
  },

  onUnload() {
    this.stopAutoRefresh();
  },

  onReady() {
    console.log('familyHealth onReady');
  },

  startAutoRefresh() {
    this.stopAutoRefresh();
    this.setData({
      refreshInterval: setInterval(() => {
        if (this.data.elderInfo) {
          this.loadElderData();
        }
      }, 30000)
    });
  },

  stopAutoRefresh() {
    if (this.data.refreshInterval) {
      clearInterval(this.data.refreshInterval);
      this.setData({ refreshInterval: null });
    }
  },

  checkLoginStatus() {
    const app = getApp();
    console.log('checkLoginStatus', app.globalData.userInfo);
    
    if (!app.globalData.userInfo) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      setTimeout(() => {
        wx.redirectTo({
          url: '../familyLogin/familyLogin'
        });
      }, 1000);
      return;
    }
    
    if (app.globalData.userInfo.role !== 'family') {
      wx.showToast({ title: '权限不足，请使用家属账号登录', icon: 'none' });
      setTimeout(() => {
        wx.redirectTo({
          url: '../familyLogin/familyLogin'
        });
      }, 1000);
      return;
    }

    if (!app.globalData.userInfo.linkedElder) {
      wx.showToast({ title: '请先绑定老人账号', icon: 'none' });
      setTimeout(() => {
        wx.redirectTo({
          url: '../familyLogin/familyLogin'
        });
      }, 1000);
      return;
    }

    this.loadElderInfo();
  },

  loadElderInfo() {
    const app = getApp();
    const userId = app.globalData.userInfo ? app.globalData.userInfo._id : null;
    
    console.log('loadElderInfo userId:', userId);
    
    wx.cloud.callFunction({
      name: 'bindElder',
      data: {
        action: 'getLinkedElder',
        userId: userId
      },
      success: res => {
        console.log('loadElderInfo success:', res);
        if (res.result && res.result.success) {
          this.setData({
            elderInfo: res.result.elderInfo
          });
          this.loadElderData();
        } else {
          wx.showToast({ title: res.result ? res.result.message : '获取老人信息失败', icon: 'none' });
          this.setData({ isLoading: false });
        }
      },
      fail: err => {
        console.error('loadElderInfo fail:', err);
        wx.showToast({ title: '获取老人信息失败', icon: 'none' });
        this.setData({ isLoading: false });
      }
    });
  },

  loadElderData() {
    console.log('loadElderData');
    this.setData({ isLoading: true });
    
    Promise.all([
      this.getHealthRecords(),
      this.getMedications()
    ]).then(() => {
      console.log('loadElderData complete');
      this.setData({ isLoading: false });
      this.initAnimations();
    }).catch(err => {
      console.error('loadElderData error:', err);
      this.setData({ isLoading: false });
    });
  },
  
  // 生成折线图的路径点
  getLinePoints(data) {
    if (!data || data.length === 0) return '';
    
    const points = data.map((value, index) => {
      const x = (index / (data.length - 1)) * 100;
      const y = 100 - value; // SVG坐标是从上往下的，所以需要反转
      return `${x},${y}`;
    });
    
    return points.join(' ');
  },

  initAnimations() {
    setTimeout(() => {
      this.setData({
        'animations.records': true,
        'animations.medications': true,
        'animations.medicalRecord': true
      });
    }, 100);
  },

  getHealthRecords() {
    return new Promise((resolve, reject) => {
      if (!this.data.elderInfo) {
        resolve();
        return;
      }
      
      console.log('getHealthRecords elderId:', this.data.elderInfo._id);
      
      wx.cloud.callFunction({
        name: 'getHealthRecords',
        data: {
          elderId: this.data.elderInfo._id
        },
        success: res => {
          console.log('getHealthRecords success:', res);
          if (res.result && res.result.success) {
            const records = res.result.records || [];
            console.log('健康记录数据:', records);
            this.setData({ healthRecords: records });
            // 初始化图表
            this.initChart();
          }
          resolve();
        },
        fail: err => {
          console.error('getHealthRecords fail:', err);
          reject(err);
        }
      });
    });
  },

  // 初始化图表
  initChart() {
    const healthRecords = this.data.healthRecords;
    if (healthRecords.length === 0) return;

    // 处理数据 - 最多显示最近7条记录
    const records = healthRecords.slice(0, 7).reverse();
    const dates = [];
    const bloodPressureSystolic = [];
    const bloodPressureDiastolic = [];
    const bloodSugar = [];

    records.forEach(record => {
      const date = new Date(record.createdAt);
      dates.push(`${date.getMonth() + 1}/${date.getDate()}`);
      
      console.log('处理记录:', record);
      
      // 处理血压数据 (0-180范围)
      if (record.bloodPressure) {
        const bp = record.bloodPressure.split('/');
        if (bp.length === 2) {
          const systolic = parseInt(bp[0]) || 0;
          const diastolic = parseInt(bp[1]) || 0;
          // 转换为百分比 (0-180 -> 0-100%)
          const systolicPercent = Math.min(systolic / 180 * 100, 100);
          const diastolicPercent = Math.min(diastolic / 180 * 100, 100);
          bloodPressureSystolic.push(systolicPercent);
          bloodPressureDiastolic.push(diastolicPercent);
          console.log('血压处理:', systolic, diastolic, systolicPercent, diastolicPercent);
        } else {
          // 只有收缩压，舒张压为0
          const systolic = parseInt(record.bloodPressure) || 0;
          const systolicPercent = Math.min(systolic / 180 * 100, 100);
          bloodPressureSystolic.push(systolicPercent);
          bloodPressureDiastolic.push(0);
          console.log('只有收缩压:', systolic, systolicPercent);
        }
      } else {
        bloodPressureSystolic.push(0);
        bloodPressureDiastolic.push(0);
      }
      
      // 处理血糖数据 (0-10范围)
      if (record.bloodSugar) {
        const sugar = parseFloat(record.bloodSugar) || 0;
        // 转换为百分比 (0-10 -> 0-100%)
        const sugarPercent = Math.min(sugar / 10 * 100, 100);
        bloodSugar.push(sugarPercent);
        console.log('血糖处理:', sugar, sugarPercent);
      } else {
        bloodSugar.push(0);
      }
      
      console.log('当前记录数据:', {
        bloodPressure: record.bloodPressure,
        bloodSugar: record.bloodSugar,
        systolic: bloodPressureSystolic[bloodPressureSystolic.length - 1],
        diastolic: bloodPressureDiastolic[bloodPressureDiastolic.length - 1],
        sugar: bloodSugar[bloodSugar.length - 1]
      });
    });

    // 调试输出
    console.log('图表数据:', {
      dates,
      bloodPressureSystolic,
      bloodPressureDiastolic,
      bloodSugar
    });

    this.setData({
      chartData: {
        categories: dates,
        series: [
          {
            name: '收缩压',
            data: bloodPressureSystolic,
            color: '#FF5722',
            unit: 'mmHg',
            max: 180
          },
          {
            name: '舒张压',
            data: bloodPressureDiastolic,
            color: '#2196F3',
            unit: 'mmHg',
            max: 180
          },
          {
            name: '血糖',
            data: bloodSugar,
            color: '#4CAF50',
            unit: 'mmol/L',
            max: 10
          }
        ]
      }
    });
  },

  getMedications() {
    return new Promise((resolve, reject) => {
      if (!this.data.elderInfo) {
        resolve();
        return;
      }
      
      console.log('getMedications elderId:', this.data.elderInfo._id);
      
      wx.cloud.callFunction({
        name: 'getMedications',
        data: {
          elderId: this.data.elderInfo._id
        },
        success: res => {
          console.log('getMedications success:', res);
          if (res.result && res.result.success) {
            this.setData({ medications: res.result.medications || [] });
          }
          resolve();
        },
        fail: err => {
          console.error('getMedications fail:', err);
          reject(err);
        }
      });
    });
  },

  switchTab(e) {
    this.setData({
      selectedTab: e.currentTarget.dataset.tab
    });
  },

  formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}`;
  },

  backToHome() {
    wx.navigateBack({
      delta: 1
    });
  },

  gotoHome() {
    wx.redirectTo({
      url: '../familyIndex/familyIndex'
    });
  },

  gotoProfile() {
    wx.navigateTo({
      url: '../familyProfile/familyProfile'
    });
  },

  showMedicalRecordEdit() {
    this.setData({
      tempMedicalRecord: this.data.elderInfo && this.data.elderInfo.medicalRecord ? this.data.elderInfo.medicalRecord : '',
      showMedicalRecordEdit: true
    });
  },

  hideMedicalRecordEdit() {
    this.setData({ showMedicalRecordEdit: false });
  },

  inputMedicalRecord(e) {
    this.setData({ tempMedicalRecord: e.detail.value });
  },

  saveMedicalRecord() {
    const { tempMedicalRecord, elderInfo } = this.data;
    
    if (!elderInfo || !elderInfo._id) {
      wx.showToast({ title: '老人信息不存在', icon: 'none' });
      return;
    }
    
    wx.cloud.callFunction({
      name: 'updateUserInfo',
      data: {
        userId: elderInfo._id,
        medicalRecord: tempMedicalRecord
      }
    }).then(res => {
      if (res.result && res.result.success) {
        wx.showToast({ title: '保存成功', icon: 'success' });
        this.setData({
          'elderInfo.medicalRecord': tempMedicalRecord,
          showMedicalRecordEdit: false
        });
      } else {
        wx.showToast({ title: '保存失败', icon: 'none' });
      }
    }).catch(() => {
      wx.showToast({ title: '保存失败', icon: 'none' });
    });
  },

  onPullDownRefresh() {
    this.loadElderData();
    setTimeout(() => {
      wx.stopPullDownRefresh();
    }, 1000);
  }
});
