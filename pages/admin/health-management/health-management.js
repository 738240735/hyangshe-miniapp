// 健康管理页面
Page({
  data: {
    activeTab: 'health',
    adminInfo: null,
    timeRange: 7, // 默认近7天
    filterType: 'all', // all: 全部, alert: 异常
    elders: [],
    filteredElders: [],
    alertStats: {
      total: 0,
      highBloodPressure: 0,
      highBloodSugar: 0
    },
    showDetailModal: false,
    selectedElder: {},
  },

  onLoad() {
    // 隐藏全局tabBar
    wx.hideTabBar();
    this.checkLoginStatus();
    this.loadHealthData();
  },

  onShow() {
    // 隐藏全局tabBar
    wx.hideTabBar();
    this.loadHealthData();
  },

  // 检查登录状态
  checkLoginStatus() {
    const token = wx.getStorageSync('adminToken');
    const adminInfoStr = wx.getStorageSync('adminInfo');
    
    if (!token || !adminInfoStr) {
      wx.redirectTo({
        url: '../login/login'
      });
      return false;
    }
    
    // 已登录，解析管理员信息
    try {
      const adminInfo = JSON.parse(adminInfoStr);
      
      // 如果没有permissions字段，根据role_type添加默认权限
      if (!adminInfo.permissions || adminInfo.permissions.length === 0) {
        switch (adminInfo.role_type) {
          case 0: // 超级管理员
            adminInfo.permissions = ['dashboard', 'orders', 'emergencies', 'users', 'content', 'sub-admins', 'health'];
            break;
          case 1: // 商家总管
            adminInfo.permissions = ['dashboard', 'orders'];
            break;
          case 2: // 运营客服
            adminInfo.permissions = ['dashboard', 'content'];
            break;
          case 3: // 护理主管
            adminInfo.permissions = ['dashboard', 'users', 'health'];
            break;
          case 4: // 工作人员
            adminInfo.permissions = ['dashboard', 'emergencies'];
            break;
          default:
            adminInfo.permissions = ['dashboard'];
        }
        // 保存更新后的adminInfo到localStorage
        wx.setStorageSync('adminInfo', JSON.stringify(adminInfo));
      }
      
      this.setData({
        adminInfo: adminInfo
      });
      return true;
    } catch (error) {
      console.error('解析管理员信息失败:', error);
      // 解析失败，跳转到登录页
      wx.redirectTo({
        url: '../login/login'
      });
      return false;
    }
  },

  // 加载健康数据
  async loadHealthData() {
    if (!this.checkLoginStatus()) return;

    wx.showLoading({ title: '加载中...' });

    try {
      // 获取所有老人用户
      const { result: usersResult } = await wx.cloud.callFunction({
        name: 'getUsers'
      });

      if (!usersResult.success) {
        throw new Error('获取用户列表失败');
      }

      // 筛选出老人用户
      const elderUsers = usersResult.users.filter(user => user.role === 'elder');

      // 获取每个老人的健康数据
      const eldersWithHealth = await Promise.all(
        elderUsers.map(async (elder) => {
          try {
            const { result: healthResult } = await wx.cloud.callFunction({
              name: 'getHealthRecords',
              data: {
                elderId: elder._id
              }
            });

            const healthRecords = healthResult.records || [];
            
            // 分析健康数据，检测异常
            const analysis = this.analyzeHealthData(healthRecords);

            return {
              ...elder,
              healthRecords: healthRecords.slice(0, 1), // 最近1条记录
              hasAlert: analysis.hasAlert,
              alertTypes: analysis.alertTypes,
              latestBloodPressure: analysis.latestBloodPressure,
              latestBloodSugar: analysis.latestBloodSugar,
              lastHealthUpdate: healthRecords.length > 0 ? healthRecords[0].createdAt : null
            };
          } catch (error) {
            console.error('获取老人健康数据失败:', error);
            return {
              ...elder,
              healthRecords: [],
              hasAlert: false,
              alertTypes: [],
              lastHealthUpdate: null
            };
          }
        })
      );

      // 计算预警统计
      const alertStats = this.calculateAlertStats(eldersWithHealth);

      this.setData({
        elders: eldersWithHealth,
        alertStats: alertStats
      });

      // 应用筛选
      this.applyFilter();

    } catch (error) {
      console.error('加载健康数据失败:', error);
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    } finally {
      wx.hideLoading();
    }
  },

  // 分析健康数据，检测异常
  analyzeHealthData(records) {
    let hasAlert = false;
    let alertTypes = [];
    let latestBloodPressure = null;
    let latestBloodSugar = null;

    // 阈值设置
    const thresholds = {
      systolicHigh: 140,   // 收缩压上限
      systolicLow: 90,     // 收缩压下限
      diastolicHigh: 90,   // 舒张压上限
      diastolicLow: 60,    // 舒张压下限
      bloodSugarHigh: 7.0, // 空腹血糖上限
      bloodSugarLow: 3.9   // 空腹血糖下限
    };

    records.forEach(record => {
      // 检查血压 - 支持字符串格式 "120/80" 和对象格式 {systolic, diastolic}
      if (record.bloodPressure) {
        let systolic, diastolic;
        
        if (typeof record.bloodPressure === 'string') {
          const parts = record.bloodPressure.split('/');
          systolic = parseFloat(parts[0]);
          diastolic = parseFloat(parts[1]);
        } else if (record.bloodPressure.systolic !== undefined) {
          systolic = parseFloat(record.bloodPressure.systolic);
          diastolic = parseFloat(record.bloodPressure.diastolic);
        }
        
        if (systolic && diastolic) {
          if (!latestBloodPressure) {
            latestBloodPressure = { systolic, diastolic };
          }

          if (systolic > thresholds.systolicHigh || systolic < thresholds.systolicLow ||
              diastolic > thresholds.diastolicHigh || diastolic < thresholds.diastolicLow) {
            hasAlert = true;
            if (!alertTypes.includes('highBloodPressure')) {
              alertTypes.push('highBloodPressure');
            }
          }
        }
      }

      // 检查血糖 - 支持字符串格式 "5.7"、"5.7mmol/L" 和对象格式 {value}
      if (record.bloodSugar) {
        let value;
        
        if (typeof record.bloodSugar === 'string') {
          // 提取数字部分，支持带单位的格式如 "5.7mmol/L"
          const match = record.bloodSugar.match(/[\d.]+/);
          value = match ? parseFloat(match[0]) : parseFloat(record.bloodSugar);
        } else if (record.bloodSugar.value !== undefined) {
          const val = record.bloodSugar.value;
          if (typeof val === 'string') {
            const match = val.match(/[\d.]+/);
            value = match ? parseFloat(match[0]) : parseFloat(val);
          } else {
            value = parseFloat(val);
          }
        }
        
        if (!isNaN(value)) {
          if (!latestBloodSugar) {
            latestBloodSugar = { value };
          }

          if (value > thresholds.bloodSugarHigh || value < thresholds.bloodSugarLow) {
            hasAlert = true;
            if (!alertTypes.includes('highBloodSugar')) {
              alertTypes.push('highBloodSugar');
            }
          }
        }
      }
    });

    return {
      hasAlert,
      alertTypes,
      latestBloodPressure,
      latestBloodSugar
    };
  },

  // 计算预警统计
  calculateAlertStats(elders) {
    let total = 0;
    let highBloodPressure = 0;
    let highBloodSugar = 0;

    elders.forEach(elder => {
      if (elder.hasAlert) {
        total++;
        if (elder.alertTypes.includes('highBloodPressure')) {
          highBloodPressure++;
        }
        if (elder.alertTypes.includes('highBloodSugar')) {
          highBloodSugar++;
        }
      }
    });

    return { total, highBloodPressure, highBloodSugar };
  },

  // 应用筛选
  applyFilter() {
    const { elders, filterType } = this.data;
    let filtered = elders;

    if (filterType === 'alert') {
      filtered = elders.filter(elder => elder.hasAlert);
    }

    this.setData({
      filteredElders: filtered
    });
  },

  // 切换时间范围
  switchTimeRange(e) {
    const range = parseInt(e.currentTarget.dataset.range);
    this.setData({ timeRange: range });
    this.loadHealthData();
  },

  // 切换筛选类型
  switchFilter(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ filterType: type });
    this.applyFilter();
  },

  // 查看老人详情
  viewElderDetail(e) {
    const elderId = e.currentTarget.dataset.elderId;
    const elder = this.data.elders.find(e => e._id === elderId);
    
    if (elder) {
      this.setData({
        selectedElder: elder,
        showDetailModal: true
      });
    }
  },

  // 关闭详情弹窗
  closeDetailModal() {
    this.setData({
      showDetailModal: false,
      selectedElder: {}
    });
  },

  // 处理导航栏切换
  handleTabChange(e) {
    const tab = e.detail.tab;
    this.setData({ activeTab: tab });
  },

  // 格式化时间
  formatTime(timestamp) {
    if (!timestamp) return '从未更新';
    const date = new Date(timestamp);
    return `${date.getMonth() + 1}月${date.getDate()}日 ${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`;
  },

  // 格式化日期
  formatDate(timestamp) {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return `${date.getMonth() + 1}/${date.getDate()}`;
  }
});
