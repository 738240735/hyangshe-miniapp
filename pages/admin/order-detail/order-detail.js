// 订单详情页面
Page({
  data: {
    orderId: '',
    orderInfo: {},
    loading: true
  },

  onLoad(options) {
    this.checkLoginStatus();
    console.log('订单详情页面加载，options:', options);
    let { orderId } = options;
    
    // 处理 orderId 为字符串 "undefined" 的情况
    if (orderId === 'undefined') {
      console.log('orderId 是字符串 "undefined"，视为 undefined 处理');
      orderId = undefined;
    }
    
    console.log('订单详情页面加载，orderId:', orderId);
    if (orderId) {
      this.setData({ orderId });
      console.log('设置 orderId 成功:', this.data.orderId);
      this.fetchOrderDetails(orderId);
    } else {
      wx.showToast({
        title: '订单ID不能为空',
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
  
  onShow() {
    console.log('订单详情页面显示，orderInfo:', this.data.orderInfo);
    console.log('订单详情页面显示，loading:', this.data.loading);
  },
  
  onReady() {
    console.log('订单详情页面就绪，orderInfo:', this.data.orderInfo);
    console.log('订单详情页面就绪，loading:', this.data.loading);
    
    // 测试 formatTime 函数
    if (this.data.orderInfo.createdAt) {
      console.log('测试 formatTime 函数，输入:', this.data.orderInfo.createdAt);
      const formattedTime = this.formatTime(this.data.orderInfo.createdAt);
      console.log('测试 formatTime 函数，输出:', formattedTime);
    }
    
    // 测试 getStatusText 函数
    if (this.data.orderInfo.status) {
      console.log('测试 getStatusText 函数，输入:', this.data.orderInfo.status);
      const statusText = this.getStatusText(this.data.orderInfo.status);
      console.log('测试 getStatusText 函数，输出:', statusText);
    }
  },

  async fetchOrderDetails(orderId) {
    if (!this.checkLoginStatus()) return;
    
    try {
      this.setData({ loading: true });
      
      console.log('获取订单详情，orderId:', orderId);
      
      // 调用云函数获取订单详情
      const { result } = await wx.cloud.callFunction({
        name: 'getOrders',
        data: {
          orderId
        }
      });
      
      console.log('获取订单详情结果:', result);
      console.log('获取订单详情结果 success:', result.success);
      console.log('获取订单详情结果 data:', result.data);
      
      if (result.success) {
        console.log('获取订单详情成功，result.data:', result.data);
        console.log('获取订单详情成功，result.data.createdAt:', result.data.createdAt);
        console.log('获取订单详情成功，result.data.status:', result.data.status);
        
        // 手动确保所有必要字段存在
        const createdAt = result.data.createdAt || result.data.createTime || new Date().toISOString();
        const status = result.data.status || 'pending';
        
        // 计算格式化的值
        const formattedCreatedAt = this.formatTime(createdAt);
        const formattedStatus = this.getStatusText(status);
        
        const orderInfo = {
          ...result.data,
          // 确保 createdAt 字段存在
          createdAt: createdAt,
          // 确保 status 字段存在
          status: status,
          // 确保 orderId 字段存在
          orderId: result.data.orderId || result.data._id,
          // 添加格式化的值
          formattedCreatedAt: formattedCreatedAt,
          formattedStatus: formattedStatus,
          // 确保其他必要字段存在
          userName: result.data.userName || '用户',
          serviceType: result.data.serviceType || '未知',
          serviceDate: result.data.serviceDate || '',
          serviceTime: result.data.serviceTime || '',
          serviceAddress: result.data.serviceAddress || result.data.address || '未设置',
          serviceDescription: result.data.serviceDescription || result.data.notes || '无',
          amount: result.data.amount || result.data.price || 0,
          paymentStatus: result.data.paymentStatus || 'unpaid',
          contactPhone: result.data.contactPhone || '未设置',
          contactName: result.data.contactName || result.data.userName || '未设置',
          // 确保创建者信息和老人信息存在
          creatorInfo: result.data.creatorInfo || null,
          elderInfo: result.data.elderInfo || null
        };
        
        console.log('设置的 orderInfo:', orderInfo);
        console.log('设置的 orderInfo.createdAt:', orderInfo.createdAt);
        console.log('设置的 orderInfo.status:', orderInfo.status);
        console.log('设置的 orderInfo.orderId:', orderInfo.orderId);
        
        // 在一个 setData 调用中同时更新 orderInfo 和 loading 字段
        console.log('准备调用 setData，orderInfo:', orderInfo);
        console.log('准备调用 setData，orderInfo.createdAt:', orderInfo.createdAt);
        console.log('准备调用 setData，orderInfo.status:', orderInfo.status);
        
        this.setData({ 
          orderInfo,
          loading: false
        }, () => {
          console.log('setData 回调执行');
          console.log('setData 后，this.data.orderInfo:', this.data.orderInfo);
          console.log('setData 后，this.data.orderInfo.createdAt:', this.data.orderInfo.createdAt);
          console.log('setData 后，this.data.orderInfo.status:', this.data.orderInfo.status);
          
          // 测试格式化函数
          if (this.data.orderInfo.createdAt) {
            const formattedTime = this.formatTime(this.data.orderInfo.createdAt);
            console.log('setData 后测试 formatTime:', formattedTime);
          }
          if (this.data.orderInfo.status) {
            const statusText = this.getStatusText(this.data.orderInfo.status);
            console.log('setData 后测试 getStatusText:', statusText);
          }
        });
        
        // 验证数据是否设置成功
        setTimeout(() => {
          console.log('验证 orderInfo:', this.data.orderInfo);
          console.log('验证 orderInfo.createdAt:', this.data.orderInfo.createdAt);
          console.log('验证 orderInfo.status:', this.data.orderInfo.status);
          console.log('验证 orderInfo.orderId:', this.data.orderInfo.orderId);
          console.log('验证 loading:', this.data.loading);
        }, 100);
      } else {
        console.error('获取订单详情失败:', result.message);
        wx.showToast({
          title: '获取订单详情失败',
          icon: 'none'
        });
        this.setData({ loading: false });
      }
    } catch (error) {
      console.error('获取订单详情失败:', error);
      wx.showToast({
        title: '获取订单详情失败',
        icon: 'none'
      });
      this.setData({ loading: false });
    }
  },

  formatTime(timestamp) {
    console.log('格式化时间，timestamp:', timestamp);
    console.log('格式化时间，timestamp 类型:', typeof timestamp);
    console.log('格式化时间，timestamp 是否存在:', timestamp !== undefined && timestamp !== null);
    console.log('格式化时间，timestamp 是否为空字符串:', timestamp === '');
    console.log('格式化时间，timestamp 长度:', timestamp ? timestamp.length : 0);
    
    // 简化判断逻辑
    if (!timestamp) {
      console.log('timestamp 为空，返回未知');
      return '未知';
    }
    
    try {
      // 确保 timestamp 是字符串
      const timestampStr = String(timestamp);
      console.log('格式化时间，timestampStr:', timestampStr);
      
      const date = new Date(timestampStr);
      console.log('格式化时间，date:', date);
      console.log('格式化时间，date.getTime():', date.getTime());
      
      if (isNaN(date.getTime())) {
        console.log('日期无效，返回未知');
        return '未知';
      }
      
      const formattedDate = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
      console.log('格式化时间，formattedDate:', formattedDate);
      return formattedDate;
    } catch (error) {
      console.error('格式化时间失败:', error);
      return '未知';
    }
  },

  getStatusText(status) {
    console.log('获取状态文本，status:', status);
    console.log('获取状态文本，status 类型:', typeof status);
    console.log('获取状态文本，status 是否存在:', status !== undefined && status !== null);
    console.log('获取状态文本，status 是否为空字符串:', status === '');
    console.log('获取状态文本，status 长度:', status ? String(status).length : 0);
    
    // 简化判断逻辑
    if (!status) {
      console.log('status 为空，返回未知');
      return '未知';
    }
    
    // 确保 status 是字符串
    const statusStr = String(status);
    console.log('获取状态文本，statusStr:', statusStr);
    
    const statusMap = {
      'pending': '待处理',
      'processing': '处理中',
      'completed': '已完成',
      'cancelled': '已取消'
    };
    
    const statusText = statusMap[statusStr] || statusStr;
    console.log('获取状态文本，statusText:', statusText);
    return statusText;
  },


});
