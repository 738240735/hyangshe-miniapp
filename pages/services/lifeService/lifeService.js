// pages/lifeService/lifeService.js
Page({
  data: {
    serviceTypes: [
      {
        id: 'housekeeping',
        name: '家政服务',
        icon: '🏠',
        desc: '打扫卫生、整理房间'
      },
      {
        id: 'meal',
        name: '送餐服务',
        icon: '🍜',
        desc: '营养午餐、晚餐配送'
      },
      {
        id: 'repair',
        name: '维修服务',
        icon: '🔧',
        desc: '家电维修、管道疏通'
      },
      {
        id: 'nursing',
        name: '护理服务',
        icon: '👨‍⚕️',
        desc: '专业护理、康复指导'
      }
    ],
    products: [],
    selectedService: null,
    selectedProduct: null,
    selectedDate: '',
    selectedTime: '',
    address: '',
    notes: '',
    orders: [],
    showOrderForm: false,
    showProductList: false,
    showOrderList: true,
    currentDate: '',
    fontSize: 'medium'
  },

  onLoad() {
    const app = getApp();
    
    this.getOrders();
    this.getUserAddress();
    this.setCurrentDate();
    this.fetchProducts();
    // 获取字体大小设置
    this.setData({
      fontSize: app.globalData.fontSize || 'medium'
    });
    
    // 启动实时刷新
    this.startRealTimeRefresh();
  },

  // 获取商品列表
  fetchProducts() {
    wx.cloud.callFunction({
      name: 'getProducts',
      data: {}
    }).then(res => {
      if (res.result && res.result.success) {
        this.setData({
          products: res.result.products
        });
      }
    }).catch(err => {
      console.error('获取商品失败:', err);
    });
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
    this.getOrders();
  },

  // 页面卸载时清除定时器
  onUnload() {
    if (this.data.refreshInterval) {
      clearInterval(this.data.refreshInterval);
    }
  },

  // 设置当前日期
  setCurrentDate() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    this.setData({
      currentDate: `${year}-${month}-${day}`
    });
  },

  // 选择服务类型
  selectService(e) {
    const serviceId = e.currentTarget.dataset.id;
    const selectedService = this.data.serviceTypes.find(s => s.id === serviceId);
    this.setData({
      selectedService: selectedService,
      selectedProduct: null,
      showProductList: true,
      showOrderList: false
    });
  },

  // 选择商品
  selectProduct(e) {
    const productId = e.currentTarget.dataset.id;
    const selectedProduct = this.data.products.find(p => p._id === productId);
    this.setData({
      selectedProduct: selectedProduct,
      showProductList: false,
      showOrderForm: true,
      showOrderList: false
    });
  },

  // 返回服务类型选择
  backToServiceTypes() {
    this.setData({
      showProductList: false,
      showOrderList: true,
      showOrderForm: false,
      selectedService: null,
      selectedProduct: null
    });
  },

  // 选择日期
  bindDateChange(e) {
    this.setData({
      selectedDate: e.detail.value
    });
  },

  // 选择时间
  bindTimeChange(e) {
    this.setData({
      selectedTime: e.detail.value
    });
  },



  // 输入地址
  inputAddress(e) {
    this.setData({
      address: e.detail.value
    });
  },

  // 输入备注
  inputNotes(e) {
    this.setData({
      notes: e.detail.value
    });
  },

  // 获取用户地址
  getUserAddress() {
    const app = getApp();
    if (app.globalData.userInfo && app.globalData.userInfo.address) {
      this.setData({
        address: app.globalData.userInfo.address
      });
    }
  },

  // 处理支付
  handlePayment() {
    const app = getApp();
    if (!app.globalData.userInfo) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      return;
    }
    
    const { selectedProduct, selectedDate, selectedTime, address } = this.data;
    
    if (!selectedProduct) {
      wx.showToast({ title: '请选择商品', icon: 'none' });
      return;
    }
    
    if (!selectedDate) {
      wx.showToast({ title: '请选择服务日期', icon: 'none' });
      return;
    }
    
    if (!selectedTime) {
      wx.showToast({ title: '请选择服务时间', icon: 'none' });
      return;
    }
    
    if (!address) {
      wx.showToast({ title: '请输入服务地址', icon: 'none' });
      return;
    }
    
    // 显示支付确认对话框
    wx.showModal({
      title: '确认支付',
      content: `您需要支付 ¥${selectedProduct.price} 用于 ${selectedProduct.name}`,
      success: (res) => {
        if (res.confirm) {
          const app = getApp();
          if (!app.globalData.userInfo) {
            wx.showToast({ title: '请先登录', icon: 'none' });
            setTimeout(() => {
              wx.redirectTo({ url: '/pages/auth/auth' });
            }, 1000);
            return;
          }
          
          // 模拟支付过程
          wx.showLoading({ title: '支付中...' });
          
          // 模拟网络请求延迟
          setTimeout(() => {
            // 创建订单并标记为已支付
            wx.cloud.callFunction({

              name: 'createOrder',
              data: {
                serviceType: selectedProduct.name,
                serviceDate: selectedDate,
                serviceTime: selectedTime,
                address: address,
                notes: this.data.notes,
                status: 'pending',
                amount: selectedProduct.price,
                paymentStatus: 'paid'
              }
            }).then(res => {
              wx.hideLoading();
              if (res.result && res.result.success) {
                wx.showToast({ title: '支付成功', icon: 'success' });
                // 重置表单
                this.setData({
                  selectedService: null,
                  selectedProduct: null,
                  selectedDate: '',
                  selectedTime: '',
                  notes: '',
                  showOrderForm: false,
                  showOrderList: true
                });
                // 刷新订单列表
                this.getOrders();
              } else {
                wx.showToast({ title: '支付失败', icon: 'none' });
              }
            }).catch(() => {
              wx.hideLoading();
              wx.showToast({ title: '支付失败', icon: 'none' });
            });
          }, 1500);
        }
      }
    });
  },

  // 格式化时间
  formatTime(isoTime) {
    if (!isoTime) return '';
    
    const date = new Date(isoTime);
    if (isNaN(date.getTime())) return isoTime;
    
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  },

  // 获取订单列表
  getOrders() {
    const app = getApp();
    if (!app.globalData.userInfo) {
      this.setData({ orders: [] });
      return;
    }
    
    const userId = app.globalData.userInfo._id;
    const openid = app.globalData.userInfo.openid;
    console.log('老人获取订单，用户ID:', userId);
    console.log('老人获取订单，OpenID:', openid);
    
    wx.cloud.callFunction({
      name: 'getOrders',
      data: {
        // 老人端直接查询自己的订单，不需要elderId
      }
    }).then(res => {
      console.log('老人获取订单列表成功:', res);
      console.log('订单数据:', res.result ? res.result.orders : []);
      if (res.result && res.result.success && res.result.orders) {
        // 格式化订单时间
        const formattedOrders = res.result.orders.map(order => ({
          ...order,
          createdAt: this.formatTime(order.createdAt)
        }));
        console.log('格式化后的订单:', formattedOrders);
        this.setData({ orders: formattedOrders });
      } else {
        console.log('老人没有订单数据');
        this.setData({ orders: [] });
      }
    }).catch(err => {
      console.error('老人获取订单列表失败:', err);
      this.setData({ orders: [] });
    });
  },

  // 返回订单列表
  backToOrderList() {
    this.setData({
      showOrderForm: false,
      showOrderList: true,
      showProductList: false,
      selectedService: null,
      selectedProduct: null
    });
  },

  // 返回商品选择页面
  backToProductList() {
    this.setData({
      showOrderForm: false,
      showProductList: true,
      showOrderList: false
    });
  },

  // 取消订单
  cancelOrder(e) {
    const app = getApp();
    if (!app.globalData.userInfo) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      setTimeout(() => {
        wx.redirectTo({ url: '/pages/auth/auth' });
      }, 1000);
      return;
    }
    
    const orderId = e.currentTarget.dataset.id;
    
    wx.showModal({
      title: '确认取消',
      content: '确定要取消这个订单吗？',
      success: (res) => {
        if (res.confirm) {
          wx.cloud.callFunction({
            name: 'updateOrderStatus',
            data: {
              orderId: orderId,
              status: 'cancelled'
            }
          }).then(res => {
            if (res.result && res.result.success) {
              wx.showToast({ title: '订单已取消', icon: 'success' });
              this.getOrders();
            } else {
              wx.showToast({ title: '订单取消失败', icon: 'none' });
            }
          }).catch(() => {
            wx.showToast({ title: '订单取消失败', icon: 'none' });
          });
        }
      }
    });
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
        selected: 1
      });
    }
  },

  // 下拉刷新处理
  onPullDownRefresh() {
    this.getOrders();
    // 停止下拉刷新动画
    setTimeout(() => {
      wx.stopPullDownRefresh();
    }, 1000);
  }
})