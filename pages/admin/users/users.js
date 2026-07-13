// pages/admin/users/users.js
Page({
  data: {
    activeTab: 'users',
    adminInfo: null,
    users: [],
    filteredUsers: [],
    loading: true,
    searchValue: '',
    statusFilter: 'all',
    roleFilter: 'all',
    page: 1,
    size: 20,
    hasMore: true
  },

  onLoad() {
    // 隐藏全局tabBar
    wx.hideTabBar();
    this.checkLoginStatus();
    this.fetchUsers();
  },

  onShow() {
    // 隐藏全局tabBar
    wx.hideTabBar();
    if (this.data.users.length === 0) {
      this.fetchUsers();
    }
  },

  checkLoginStatus() {
    const adminToken = wx.getStorageSync('adminToken');
    const adminInfoStr = wx.getStorageSync('adminInfo');
    
    if (!adminToken || !adminInfoStr) {
      wx.redirectTo({
        url: '/pages/admin/login/login'
      });
      return false;
    }
    
    // 检查权限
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
      
      // 检查权限
      if (!adminInfo.permissions.includes('users')) {
        wx.showToast({
          title: '权限不足',
          icon: 'none'
        });
        wx.redirectTo({
          url: '../dashboard/dashboard'
        });
        return false;
      }
      
      this.setData({
        adminInfo: adminInfo
      });
      return true;
    } catch (error) {
      console.error('解析管理员信息失败:', error);
      wx.redirectTo({
        url: '/pages/admin/login/login'
      });
      return false;
    }
  },

  async fetchUsers(refresh = false) {
    if (!this.checkLoginStatus()) return;

    if (refresh) {
      this.setData({ loading: true, page: 1, hasMore: true });
    }

    try {
      console.log('开始获取用户列表，refresh:', refresh);
      const { result } = await wx.cloud.callFunction({
        name: 'getUsers',
        data: {
          page: refresh ? 1 : this.data.page,
          size: this.data.size,
          status: '' // 不按状态筛选，在客户端处理
        }
      });

      console.log('获取用户列表结果:', result);
      const newUsers = result.users || [];
      console.log('获取到的用户数据数量:', newUsers.length);
      console.log('第一个用户数据:', newUsers.length > 0 ? newUsers[0] : '无数据');
      
      // 为每个用户添加avatarText字段
      const processedUsers = newUsers.map(user => ({
        ...user,
        avatarText: (user.realName || user.nickname || '用').charAt(0),
        // 确保每个用户都有唯一标识
        id: user._id || user.id
      }));
      
      // 去重处理，确保用户数据不重复
      const updatedUsers = refresh ? processedUsers : [
        ...this.data.users,
        ...processedUsers.filter(newUser => 
          !this.data.users.some(existingUser => existingUser._id === newUser._id)
        )
      ];

      console.log('最终用户数据数量:', updatedUsers.length);
      this.setData({
        users: updatedUsers,
        filteredUsers: updatedUsers,
        loading: false,
        hasMore: newUsers.length === this.data.size,
        page: refresh ? 2 : this.data.page + 1
      });
    } catch (error) {
      console.error('获取用户失败:', error);
      wx.showToast({
        title: '获取用户失败',
        icon: 'none'
      });
      this.setData({ loading: false });
    }
  },

  handleSearch(e) {
    const searchValue = e.detail.value;
    this.setData({ searchValue });
    this.filterUsers();
  },

  clearSearch() {
    this.setData({ searchValue: '' });
    this.filterUsers();
  },

  handleStatusFilter(e) {
    const statusFilter = e.currentTarget.dataset.status;
    this.setData({ statusFilter, searchValue: '' });
    this.filterUsers();
  },

  handleRoleFilter(e) {
    const roleFilter = e.currentTarget.dataset.role;
    this.setData({ roleFilter, searchValue: '' });
    this.filterUsers();
  },

  filterUsers() {
    const { users, searchValue, roleFilter, statusFilter } = this.data;
    const filteredUsers = users.filter(user => {
      // 排除管理员用户
      if (user.role === 'admin') {
        return false;
      }
      
      // 搜索筛选
      const matchesSearch = !searchValue || 
        (user.realName && user.realName.includes(searchValue)) ||
        (user.nickname && user.nickname.includes(searchValue)) ||
        (user.phone && user.phone.includes(searchValue)) ||
        (user.uid && user.uid.toString().includes(searchValue)) ||
        (user.username && user.username.includes(searchValue));
      
      // 角色筛选
      const matchesRole = roleFilter === 'all' || user.role === roleFilter;
      
      // 状态筛选
      const matchesStatus = statusFilter === 'all' || user.status === statusFilter;
      
      return matchesSearch && matchesRole && matchesStatus;
    });
    this.setData({ filteredUsers });
  },

  async handleViewDetails(e) {
    console.log('handleViewDetails事件对象:', e);
    console.log('currentTarget dataset:', e.currentTarget ? e.currentTarget.dataset : null);
    
    // 从currentTarget的dataset中获取userId
    const userId = e.currentTarget ? e.currentTarget.dataset.userId || e.currentTarget.dataset.user_id : null;
    console.log('查看用户详情，userId:', userId);
    
    if (!userId) {
      wx.showToast({ title: '获取用户ID失败', icon: 'none' });
      return;
    }
    
    wx.navigateTo({
      url: `/pages/admin/user-detail/user-detail?userId=${userId}`
    });
  },

  formatTime(timestamp) {
    if (!timestamp) return '未知';
    const date = new Date(timestamp);
    return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.fetchUsers();
    }
  },

  onPullDownRefresh() {
    this.fetchUsers(true);
    wx.stopPullDownRefresh();
  },

  navigateToTab(e) {
    const url = e.currentTarget.dataset.url;
    wx.navigateTo({
      url
    });
  },

  // 处理导航栏切换
  handleTabChange(e) {
    const tab = e.detail.tab;
    this.setData({ activeTab: tab });
  },

  // 确认删除用户
  confirmDeleteUser(e) {
    console.log('confirmDeleteUser事件对象:', e);
    console.log('currentTarget dataset:', e.currentTarget ? e.currentTarget.dataset : null);
    
    // 从currentTarget的dataset中获取userId
    const userId = e.currentTarget ? e.currentTarget.dataset.userId || e.currentTarget.dataset.user_id : null;
    console.log('确认删除用户，userId:', userId);
    
    if (!userId) {
      wx.showToast({ title: '获取用户ID失败', icon: 'none' });
      return;
    }
    
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个用户吗？此操作不可撤销。',
      success: (res) => {
        if (res.confirm) {
          console.log('用户确认删除，开始执行删除操作，userId:', userId);
          this.deleteUser(userId);
        }
      }
    });
  },

  // 删除用户
  async deleteUser(userId) {
    try {
      wx.showLoading({ title: '删除中...' });
      console.log('开始删除用户，userId:', userId);
      
      if (!userId) {
        wx.hideLoading();
        wx.showToast({ title: '用户ID为空，无法删除', icon: 'none' });
        return;
      }
      
      const { result } = await wx.cloud.callFunction({
        name: 'deleteUser',
        data: { userId: userId }
      });
      
      console.log('删除用户结果:', result);
      wx.hideLoading();
      
      if (result.success) {
        wx.showToast({ title: '删除成功', icon: 'success' });
        // 刷新用户列表
        this.fetchUsers(true);
      } else {
        console.error('删除失败原因:', result.message);
        wx.showToast({ title: '删除失败: ' + (result.message || '未知错误'), icon: 'none' });
      }
    } catch (error) {
      wx.hideLoading();
      console.error('删除用户失败:', error);
      wx.showToast({ title: '删除失败: ' + (error.message || '网络错误'), icon: 'none' });
    }
  }
});