// pages/familyService/familyService.js
Page({
  data: {
    elderInfo: null,
    serviceTypes: [
      {
        id: 'housekeeping',
        name: '家政服务',
        icon: '🏠',
        desc: '打扫卫生、整理房间',
        price: ''
      },
      {
        id: 'meal',
        name: '送餐服务',
        icon: '🍜',
        desc: '营养午餐、晚餐配送',
        price: ''
      },
      {
        id: 'repair',
        name: '维修服务',
        icon: '🔧',
        desc: '家电维修、管道疏通',
        price: ''
      },
      {
        id: 'nursing',
        name: '护理服务',
        icon: '👨‍⚕️',
        desc: '专业护理、康复指导',
        price: ''
      }
    ],
    products: [],
    selectedService: null,
    selectedProduct: null,
    selectedDate: '',
    selectedTime: '',
    address: '',
    selectedAddress: null,
    notes: '',
    orders: [],
    showOrderForm: false,
    showOrderList: true,
    showProductList: false,
    currentDate: '',
    isLoading: true,
    refreshInterval: null,
    // 动画状态
    animations: {
      orderList: false,
      serviceGrid: false
    }
  },

  onLoad() {
    this.checkLoginStatus();
    this.initAnimations();
  },

  onShow() {
    if (this.data.elderInfo && this.data.showOrderList) {
      this.getOrders();
    }
    
    // 启动自动刷新机制，每30秒刷新一次订单列表
    this.startAutoRefresh();
    
    // 从地址管理页面返回时获取选择的地址
    const pages = getCurrentPages();
    const prevPage = pages[pages.length - 2];
    if (prevPage && prevPage.data.selectedAddress) {
      const selectedAddress = prevPage.data.selectedAddress;
      this.setData({
        selectedAddress: selectedAddress,
        address: selectedAddress.detail
      });
    }
  },

  onUnload() {
    // 清除自动刷新定时器
    this.stopAutoRefresh();
  },

  // 初始化动画
  initAnimations() {
    setTimeout(() => {
      this.setData({
        'animations.orderList': true,
        'animations.serviceGrid': true
      });
    }, 100);
  },

  // 启动自动刷新
  startAutoRefresh() {
    // 先清除之前的定时器
    this.stopAutoRefresh();
    
    // 设置新的定时器，每30秒刷新一次订单列表
    this.setData({
      refreshInterval: setInterval(() => {
        if (this.data.elderInfo && this.data.showOrderList) {
          this.getOrders();
        }
      }, 30000)
    });
  },

  // 停止自动刷新
  stopAutoRefresh() {
    if (this.data.refreshInterval) {
      clearInterval(this.data.refreshInterval);
      this.setData({ refreshInterval: null });
    }
  },

  // 检查登录状态
  checkLoginStatus() {
    const app = getApp();
    if (!app.globalData.userInfo || app.globalData.userInfo.role !== 'family') {
      // 未登录或不是家属角色，跳转到家属登录页
      wx.redirectTo({
        url: '../familyLogin/familyLogin'
      });
      return;
    }

    if (!app.globalData.userInfo.linkedElder) {
      // 未绑定老人，跳转到绑定页面
      wx.redirectTo({
        url: '../familyLogin/familyLogin'
      });
      return;
    }

    // 已登录且已绑定老人，加载老人信息
    this.loadElderInfo();
  },

  // 加载老人信息
  loadElderInfo() {
    const app = getApp();
    const userId = app.globalData.userInfo ? app.globalData.userInfo._id : null;
    
    wx.cloud.callFunction({
      name: 'bindElder',
      data: {
        action: 'getLinkedElder',
        userId: userId
      },
      success: res => {
        if (res.result.success) {
          this.setData({
            elderInfo: res.result.elderInfo
          });
          // 设置当前日期
          this.setCurrentDate();
          // 获取老人地址
          this.getUserAddress();
          // 获取订单列表
          this.getOrders();
        } else {
          wx.showToast({ title: '获取老人信息失败', icon: 'none' });
          this.setData({ isLoading: false });
        }
      },
      fail: err => {
        console.error('获取老人信息失败', err);
        wx.showToast({ title: '获取老人信息失败', icon: 'none' });
        this.setData({ isLoading: false });
      }
    });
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

  // 获取老人地址
  getUserAddress() {
    if (this.data.elderInfo && this.data.elderInfo.address) {
      this.setData({
        address: this.data.elderInfo.address
      });
    }
  },

  // 选择服务商品
  selectService(e) {
    const serviceId = e.currentTarget.dataset.id;
    const selectedService = this.data.serviceTypes.find(s => s.id === serviceId);
    this.setData({
      selectedService: selectedService,
      showProductList: true,
      showOrderList: false
    });
    // 获取该服务类型的商品
    this.fetchProducts(selectedService.id);
  },

  // 获取商品列表
  fetchProducts(category) {
    wx.cloud.callFunction({
      name: 'getProducts',
      data: {}
    }).then(res => {
      if (res.result && res.result.success) {
        // 筛选出对应分类的商品
        const filteredProducts = res.result.products.filter(product => (product.category || 'housekeeping') === category);
        this.setData({ products: filteredProducts });
      } else {
        this.setData({ products: [] });
      }
    }).catch(err => {
      console.error('获取商品失败:', err);
      this.setData({ products: [] });
    });
  },

  // 选择商品
  selectProduct(e) {
    const productId = e.currentTarget.dataset.id;
    const selectedProduct = this.data.products.find(p => p._id === productId);
    this.setData({
      selectedProduct: selectedProduct,
      showOrderForm: true,
      showProductList: false,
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
      selectedProduct: null,
      products: []
    });
    // 重新初始化动画
    this.initAnimations();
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

  // 处理支付
  handlePayment() {
    const { selectedProduct, selectedDate, selectedTime, address } = this.data;
    
    if (!selectedProduct) {
      wx.showToast({ title: '请选择服务商品', icon: 'none' });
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
      wx.showToast({ title: '请填写服务地址', icon: 'none' });
      return;
    }
    
    // 显示支付确认对话框
    wx.showModal({
      title: '确认支付',
      content: `您需要支付 ¥${selectedProduct.price} 用于 ${selectedProduct.name}`,
      success: (res) => {
        if (res.confirm) {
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
                elderId: this.data.elderInfo._id, // 关联老人ID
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
            }).catch(err => {
              wx.hideLoading();
              console.error('订单提交失败:', err);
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
    this.setData({ isLoading: true });
    const elderId = this.data.elderInfo ? this.data.elderInfo._id : null;
    
    wx.cloud.callFunction({
      name: 'getOrders',
      data: {
        elderId: elderId // 获取指定老人的订单
      }
    }).then(res => {
      if (res.result && res.result.success && res.result.orders) {
        // 格式化订单时间
        const formattedOrders = res.result.orders.map(order => ({
          ...order,
          createdAt: this.formatTime(order.createdAt)
        }));
        this.setData({ orders: formattedOrders });
      } else {
        this.setData({ orders: [] });
      }
      this.setData({ isLoading: false });
    }).catch(err => {
      console.error('获取订单列表失败:', err);
      this.setData({ orders: [], isLoading: false });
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
    // 重新初始化动画
    this.initAnimations();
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
          }).catch(err => {
            console.error('订单取消失败:', err);
            wx.showToast({ title: '订单取消失败', icon: 'none' });
          });
        }
      }
    });
  },

  // 返回上一级页面
  backToHome() {
    wx.navigateBack({
      delta: 1
    });
  },

  // 跳转到首页
  gotoHome() {
    wx.redirectTo({
      url: '../familyIndex/familyIndex'
    });
  },

  // 跳转到个人中心
  gotoProfile() {
    wx.navigateTo({
      url: '../familyProfile/familyProfile'
    });
  },

  // 下拉刷新处理
  onPullDownRefresh() {
    if (this.data.showOrderList) {
      this.getOrders();
    }
    // 停止下拉刷新动画
    setTimeout(() => {
      wx.stopPullDownRefresh();
    }, 1000);
  }
});