// pages/admin/orders/orders.js
Page({
  data: {
    activeTab: 'orders',
    orders: [],
    filteredOrders: [],
    loading: true,
    searchValue: '',
    statusFilter: 'all',
    page: 1,
    size: 20,
    hasMore: true,
    currentOrderId: '',
    showActionSheet: false,
    adminInfo: {},
    refreshInterval: null,
    // 商品管理相关状态
    products: [],
    filteredProducts: [],
    productLoading: true,
    productSearchValue: '',
    productCategoryFilter: 'all',
    showProductModal: false,
    isEditing: false,
    currentProduct: {
      _id: '',
      name: '',
      description: '',
      price: '',
      categoryIndex: 0
    },
    categories: [
      { id: 'housekeeping', name: '家政服务' },
      { id: 'meal', name: '送餐服务' },
      { id: 'repair', name: '维修服务' },
      { id: 'nursing', name: '护理服务' }
    ]
  },

  onLoad() {
    // 隐藏全局tabBar
    wx.hideTabBar();
    this.checkLoginStatus();
    this.fetchOrders();
  },

  onShow() {
    // 隐藏全局tabBar
    wx.hideTabBar();
    if (this.data.orders.length === 0) {
      this.fetchOrders();
    }
    
    // 如果当前是商品管理标签，获取商品列表
    if (this.data.activeTab === 'products' && this.data.products.length === 0) {
      this.fetchProducts();
    }
    
    // 启动自动刷新机制，每30秒刷新一次订单列表
    this.startAutoRefresh();
  },

  onUnload() {
    // 清除自动刷新定时器
    this.stopAutoRefresh();
  },

  // 启动自动刷新
  startAutoRefresh() {
    // 先清除之前的定时器
    this.stopAutoRefresh();
    
    // 设置新的定时器，每30秒刷新一次订单列表
    this.setData({
      refreshInterval: setInterval(() => {
        this.fetchOrders(true); // 刷新模式，重新加载第一页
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

  checkLoginStatus() {
    const token = wx.getStorageSync('adminToken');
    const adminInfoStr = wx.getStorageSync('adminInfo');
    
    console.log('adminToken:', token);
    console.log('adminInfoStr:', adminInfoStr);
    
    if (!token || !adminInfoStr) {
      // 未登录，跳转到登录页
      console.log('未登录，跳转到登录页');
      wx.redirectTo({
        url: '../login/login'
      });
      return false;
    }
    
    // 检查权限
    try {
      const adminInfo = JSON.parse(adminInfoStr);
      console.log('adminInfo:', adminInfo);
      console.log('role_type:', adminInfo.role_type);
      console.log('permissions:', adminInfo.permissions);
      
      // 如果没有permissions字段，根据role_type添加默认权限
      if (!adminInfo.permissions || adminInfo.permissions.length === 0) {
        console.log('没有permissions字段，添加默认权限');
        switch (adminInfo.role_type) {
          case 0: // 超级管理员
            console.log('超级管理员，添加所有权限');
            adminInfo.permissions = ['dashboard', 'orders', 'emergencies', 'help', 'users', 'content', 'sub-admins', 'health', 'products'];
            break;
          case 1: // 商家总管
            console.log('商家总管，添加相关权限');
            adminInfo.permissions = ['dashboard', 'orders', 'products'];
            break;
          case 2: // 运营客服
            console.log('运营客服，添加相关权限');
            adminInfo.permissions = ['dashboard', 'content'];
            break;
          case 3: // 护理主管
            console.log('护理主管，添加相关权限');
            adminInfo.permissions = ['dashboard', 'users', 'health'];
            break;
          case 4: // 工作人员
            console.log('工作人员，添加相关权限');
            adminInfo.permissions = ['dashboard', 'emergencies', 'help'];
            break;
          default:
            console.log('默认角色，添加基本权限');
            adminInfo.permissions = ['dashboard'];
        }
        // 保存更新后的adminInfo到localStorage
        wx.setStorageSync('adminInfo', JSON.stringify(adminInfo));
        console.log('保存更新后的adminInfo:', adminInfo);
      }
      
      this.setData({ adminInfo: adminInfo });
      
      if (!adminInfo.permissions.includes('orders') && !adminInfo.permissions.includes('products')) {
        console.log('没有orders或products权限，跳转到dashboard');
        wx.showToast({
          title: '权限不足',
          icon: 'none'
        });
        wx.redirectTo({
          url: '../dashboard/dashboard'
        });
        return false;
      }
      
      console.log('权限检查通过');
    } catch (error) {
      console.error('解析管理员信息失败:', error);
      wx.redirectTo({
        url: '../login/login'
      });
      return false;
    }
    
    return true;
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

  // 处理单个订单
  processOrder(order) {
    const orderId = order.orderId || order._id;
    if (orderId) {
      order.orderId = orderId;
      order.formattedStatus = this.getStatusText(order.status);
      // 格式化订单时间
      order.createdAt = this.formatTime(order.createdAt);
    }
    return orderId ? { orderId, order } : null;
  },

  async fetchOrders(refresh = false) {
    if (!this.checkLoginStatus()) return;

    if (refresh) {
      this.setData({ loading: true, page: 1, hasMore: true });
    }

    try {
      const { result } = await wx.cloud.callFunction({
        name: 'getOrders',
        data: {
          page: refresh ? 1 : this.data.page,
          size: this.data.size,
          status: this.data.statusFilter === 'all' ? '' : this.data.statusFilter,
          isAdmin: true // 管理员模式，查询所有订单
        }
      });

      const newOrders = result.orders || [];
      const orderMap = {};
      
      if (refresh) {
        // 刷新模式，只处理新订单
        newOrders.forEach(order => {
          const processed = this.processOrder(order);
          if (processed) {
            orderMap[processed.orderId] = processed.order;
          }
        });
      } else {
        // 加载更多模式，先添加现有订单，再添加新订单
        // 先添加现有订单
        this.data.orders.forEach(order => {
          const processed = this.processOrder(order);
          if (processed) {
            orderMap[processed.orderId] = processed.order;
          }
        });
        // 再添加新订单，覆盖重复的订单
        newOrders.forEach(order => {
          const processed = this.processOrder(order);
          if (processed) {
            orderMap[processed.orderId] = processed.order;
          }
        });
      }
      
      // 将对象转换回数组
      const updatedOrders = Object.values(orderMap);

      this.setData({
        orders: updatedOrders,
        filteredOrders: updatedOrders,
        loading: false,
        hasMore: newOrders.length === this.data.size,
        page: refresh ? 2 : this.data.page + 1
      });
    } catch (error) {
      console.error('获取订单失败:', error);
      wx.showToast({
        title: '获取订单失败',
        icon: 'none'
      });
      this.setData({ loading: false });
    }
  },

  handleSearch(e) {
    const searchValue = e.detail.value;
    this.setData({ searchValue });
    this.filterOrders();
  },

  handleStatusFilter(e) {
    const statusFilter = e.currentTarget.dataset.status;
    this.setData({ statusFilter, searchValue: '' });
    this.fetchOrders(true);
  },

  filterOrders() {
    const { orders, searchValue } = this.data;
    const filteredOrders = orders.filter(order => {
      const matchesSearch = !searchValue || 
        order.serviceName.includes(searchValue) ||
        order.userId.includes(searchValue) ||
        order.orderId.includes(searchValue);
      return matchesSearch;
    });
    this.setData({ filteredOrders });
  },

  async handleUpdateStatus(e) {
    if (!this.checkLoginStatus()) return;
    
    // 获取订单 ID 和状态
    const orderId = e.currentTarget.dataset.orderId || e.currentTarget.dataset.orderid;
    const status = e.currentTarget.dataset.status;
    
    if (!orderId || !status) {
      wx.showToast({
        title: '参数错误',
        icon: 'none'
      });
      return;
    }
    
    wx.showModal({
      title: '确认操作',
      content: `确定要将订单状态更新为${this.getStatusText(status)}吗？`,
      success: async (res) => {
        if (res.confirm) {
          try {
            wx.showLoading({ title: '处理中...' });
            
            const { result } = await wx.cloud.callFunction({
              name: 'updateOrderStatus',
              data: {
                orderId,
                status,
                adminId: this.data.adminInfo._id,
                username: this.data.adminInfo.username
              }
            });

            if (result.success) {
              // 更新本地订单状态
              const updatedOrders = this.data.orders.map(order => 
                order.orderId === orderId 
                  ? { ...order, status, formattedStatus: this.getStatusText(status) }
                  : order
              );
              
              this.setData({ orders: updatedOrders, filteredOrders: updatedOrders });
              
              wx.showToast({
                title: '状态更新成功',
                icon: 'success'
              });
            } else {
              wx.showToast({
                title: '状态更新失败',
                icon: 'none'
              });
            }
          } catch (error) {
            console.error('更新订单状态失败:', error);
            wx.showToast({
              title: '操作失败',
              icon: 'none'
            });
          } finally {
            wx.hideLoading();
          }
        }
      }
    });
  },

  getStatusText(status) {
    const statusMap = {
      'pending': '待处理',
      'processing': '处理中',
      'completed': '已完成',
      'cancelled': '已取消'
    };
    return statusMap[status] || status;
  },

  async handleViewDetails(e) {
    // 尝试两种方式获取 orderId
    const orderId = e.currentTarget.dataset.orderId || e.currentTarget.dataset.orderid;
    
    if (orderId) {
      wx.navigateTo({
        url: `/pages/admin/order-detail/order-detail?orderId=${orderId}`
      });
    } else {
      wx.showToast({
        title: '获取订单 ID 失败',
        icon: 'none'
      });
    }
  },




  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.fetchOrders();
    }
  },

  onPullDownRefresh() {
    this.fetchOrders(true);
    wx.stopPullDownRefresh();
  },

  navigateToTab(e) {
    const url = e.currentTarget.dataset.url;
    wx.navigateTo({ url });
  },

  // 处理标签切换
  handleTabChange(e) {
    // 同时支持两种传递tab值的方式
    const tab = e.currentTarget?.dataset?.tab || e.detail?.tab;
    console.log('切换到标签:', tab);
    if (tab) {
      this.setData({ activeTab: tab }, () => {
        console.log('activeTab 已更新为:', this.data.activeTab);
        // 如果切换到商品管理标签，获取商品列表
        if (tab === 'products') {
          console.log('切换到商品管理标签，获取商品列表');
          this.fetchProducts();
        }
      });
    }
  },

  // 获取商品列表
  async fetchProducts() {
    if (!this.checkLoginStatus()) return;

    console.log('开始获取商品列表');
    this.setData({ productLoading: true });

    try {
      console.log('调用云函数 getProducts');
      const { result } = await wx.cloud.callFunction({
        name: 'getProducts',
        data: {}
      });

      console.log('获取商品列表结果:', result);
      if (result.success) {
        console.log('获取商品列表成功，商品数量:', result.products.length);
        // 为每个商品添加categoryName属性
        const productsWithCategory = result.products.map(product => {
          const category = this.data.categories.find(c => c.id === product.category);
          return {
            ...product,
            categoryName: category ? category.name : ''
          };
        });
        this.setData({
          products: productsWithCategory,
          filteredProducts: productsWithCategory,
          productLoading: false
        });
      } else {
        console.log('获取商品列表失败');
        this.setData({ productLoading: false });
      }
    } catch (error) {
      console.error('获取商品失败:', error);
      this.setData({ productLoading: false });
    }
  },

  // 处理商品搜索
  handleProductSearch(e) {
    const productSearchValue = e.detail.value;
    this.setData({ productSearchValue });
    this.filterProducts();
  },

  // 筛选商品
  filterProducts() {
    const { products, productSearchValue, productCategoryFilter } = this.data;
    const filteredProducts = products.filter(product => {
      const matchesSearch = !productSearchValue || 
        product.name.includes(productSearchValue) ||
        product.description.includes(productSearchValue);
      const matchesCategory = productCategoryFilter === 'all' || 
        product.category === productCategoryFilter;
      return matchesSearch && matchesCategory;
    });
    this.setData({ filteredProducts });
  },

  // 处理商品分类筛选
  handleCategoryFilter(e) {
    const productCategoryFilter = e.currentTarget.dataset.category;
    this.setData({ productCategoryFilter, productSearchValue: '' });
    this.filterProducts();
  },

  // 显示添加商品表单
  showAddProductForm() {
    // 重置表单数据
    this.setData({
      isEditing: false,
      currentProduct: {
        _id: '',
        name: '',
        description: '',
        price: '',
        categoryIndex: 0
      },
      showProductModal: true
    });
  },

  // 隐藏商品表单
  hideProductModal() {
    this.setData({ showProductModal: false });
  },

  // 阻止事件冒泡
  stopPropagation(e) {
    if (e && e.stopPropagation) {
      e.stopPropagation();
    }
  },

  // 输入商品名称
  inputProductName(e) {
    this.setData({
      'currentProduct.name': e.detail.value
    });
  },

  // 输入商品描述
  inputProductDescription(e) {
    this.setData({
      'currentProduct.description': e.detail.value
    });
  },

  // 输入商品价格
  inputProductPrice(e) {
    this.setData({
      'currentProduct.price': e.detail.value
    });
  },

  // 选择商品分类
  bindCategoryChange(e) {
    console.log('bindCategoryChange被触发:', e.detail.value);
    this.setData({
      'currentProduct.categoryIndex': Number(e.detail.value)
    });
    console.log('categoryIndex已更新:', this.data.currentProduct.categoryIndex);
  },

  // 保存商品
  async saveProduct() {
    const { _id, name, description, price, categoryIndex } = this.data.currentProduct;
    const category = this.data.categories[categoryIndex].id;

    // 验证表单
    if (!name) {
      wx.showToast({ title: '请输入商品名称', icon: 'none' });
      return;
    }

    if (!price) {
      wx.showToast({ title: '请输入商品价格', icon: 'none' });
      return;
    }

    try {
      wx.showLoading({ title: '保存中...' });

      const { result } = await wx.cloud.callFunction({
        name: 'saveProduct',
        data: {
          _id,
          name,
          description,
          price: parseFloat(price),
          category,
          adminId: this.data.adminInfo._id,
          username: this.data.adminInfo.username
        }
      });

      if (result.success) {
        wx.showToast({ title: '保存成功', icon: 'success' });
        // 重新获取商品列表
        this.fetchProducts();
        // 隐藏模态框
        this.hideProductModal();
      } else {
        wx.showToast({ title: '保存失败', icon: 'none' });
      }
    } catch (error) {
      console.error('保存商品失败:', error);
      wx.showToast({ title: '保存失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  },

  // 编辑商品
  editProduct(e) {
    const productId = e.currentTarget.dataset.productid;
    const product = this.data.products.find(p => p._id === productId);
    if (product) {
      // 找到商品分类的索引
      const categoryIndex = this.data.categories.findIndex(c => c.id === product.category);
      this.setData({
        isEditing: true,
        currentProduct: {
          _id: product._id,
          name: product.name,
          description: product.description,
          price: product.price.toString(),
          categoryIndex: categoryIndex >= 0 ? categoryIndex : 0
        },
        showProductModal: true
      });
    }
  },



  // 删除商品
  async deleteProduct(e) {
    if (!this.checkLoginStatus()) return;
    
    const productId = e.currentTarget.dataset.productid;
    
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个商品吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            wx.showLoading({ title: '处理中...' });
            
            const { result } = await wx.cloud.callFunction({
              name: 'deleteProduct',
              data: {
                productId,
                adminId: this.data.adminInfo._id,
                username: this.data.adminInfo.username
              }
            });

            if (result.success) {
              // 更新本地商品列表
              const updatedProducts = this.data.products.filter(product => product._id !== productId);
              this.setData({ 
                products: updatedProducts, 
                filteredProducts: updatedProducts 
              });
              
              wx.showToast({
                title: '删除成功',
                icon: 'success'
              });
            } else {
              wx.showToast({
                title: '删除失败',
                icon: 'none'
              });
            }
          } catch (error) {
            console.error('删除商品失败:', error);
            wx.showToast({
              title: '操作失败',
              icon: 'none'
            });
          } finally {
            wx.hideLoading();
          }
        }
      }
    });
  }
});