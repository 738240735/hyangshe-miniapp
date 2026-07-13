// pages/admin/content/content.js
Page({
  data: {
    contents: [],
    filteredContents: [],
    loading: true,
    searchValue: '',
    typeFilter: 'all',
    page: 1,
    size: 20,
    hasMore: true,
    isLoggedIn: false,
    activeTab: 'content',
    adminInfo: null,
    // 编辑表单相关
    showEditForm: false,
    editingContent: {
      title: '',
      content: '',
      summary: '',
      type: 'announcement',
      author: '系统'
    },
    dateValue: '',
    timeValue: '',
    typeOptions: [
      { value: 'announcement', label: '公告' },
      { value: 'news', label: '新闻' }
    ],
    typeIndex: 0,
    selectedType: { value: 'announcement', label: '公告' }
  },

  onLoad() {
    // 隐藏全局tabBar
    wx.hideTabBar();
    this.checkLoginStatus();
    this.fetchContents(true);
  },

  onShow() {
    // 隐藏全局tabBar
    wx.hideTabBar();
    if (this.data.contents.length === 0) {
      this.fetchContents(true);
    }
  },

  checkLoginStatus() {
    const adminToken = wx.getStorageSync('adminToken');
    const adminInfoStr = wx.getStorageSync('adminInfo');
    
    if (!adminToken || !adminInfoStr) {
      wx.redirectTo({
        url: '/pages/admin/login/login'
      });
      this.setData({ isLoggedIn: false });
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
      
      this.setData({
        adminInfo: adminInfo,
        isLoggedIn: true
      });
      
      if (!adminInfo.permissions.includes('content')) {
        wx.showToast({
          title: '权限不足',
          icon: 'none'
        });
        wx.redirectTo({
          url: '../dashboard/dashboard'
        });
        this.setData({ isLoggedIn: false });
        return false;
      }
    } catch (error) {
      console.error('解析管理员信息失败:', error);
      wx.redirectTo({
        url: '/pages/admin/login/login'
      });
      this.setData({ isLoggedIn: false });
      return false;
    }
    
    return true;
  },

  async fetchContents(refresh = false) {
    if (!this.checkLoginStatus()) return;

    if (refresh) {
      this.setData({ loading: true, page: 1, hasMore: true });
    }

    try {
      // 添加超时处理
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('请求超时，请稍后重试')), 8000);
      });

      const { result } = await Promise.race([
        wx.cloud.callFunction({
          name: 'getContents',
          data: {
            page: refresh ? 1 : this.data.page,
            size: this.data.size,
            type: this.data.typeFilter === 'all' ? '' : this.data.typeFilter
          }
        }),
        timeoutPromise
      ]);

      if (!result || !result.success) {
        throw new Error(result?.message || '获取内容失败');
      }

      const newContents = result.data?.contents || [];
      // 去重处理，确保内容数据不重复
      const updatedContents = refresh ? newContents : [
        ...this.data.contents,
        ...newContents.filter(newContent => 
          !this.data.contents.some(existingContent => existingContent._id === newContent._id)
        )
      ];

      this.setData({
        contents: updatedContents,
        filteredContents: updatedContents,
        loading: false,
        hasMore: newContents.length === this.data.size,
        page: refresh ? 2 : this.data.page + 1
      });
    } catch (error) {
      console.error('获取内容失败:', error);
      wx.showToast({
        title: error.message || '获取内容失败，请稍后重试',
        icon: 'none',
        duration: 2000
      });
      this.setData({ loading: false });
    }
  },

  handleSearch(e) {
    const searchValue = e.detail.value;
    this.setData({ searchValue });
    this.filterContents();
  },

  clearSearch() {
    this.setData({ searchValue: '' });
    this.filterContents();
  },

  handleTypeFilter(e) {
    const typeFilter = e.currentTarget.dataset.type;
    this.setData({ typeFilter, searchValue: '' });
    this.fetchContents(true);
  },

  filterContents() {
    const { contents, searchValue } = this.data;
    const filteredContents = contents.filter(content => {
      const matchesSearch = !searchValue || 
        content.title.includes(searchValue) ||
        content.content.includes(searchValue) ||
        (content.author && content.author.includes(searchValue)) ||
        (content.summary && content.summary.includes(searchValue));
      return matchesSearch;
    });
    this.setData({ filteredContents });
  },

  handleAddContent() {
    // 打开编辑表单，创建新内容
    this.setData({
      showEditForm: true,
      editingContent: {
        title: '',
        content: '',
        summary: '',
        type: 'announcement',
        author: '系统'
      },
      dateValue: '',
      timeValue: '',
      typeIndex: 0,
      selectedType: { value: 'announcement', label: '公告' }
    });
  },

  handleEditContent(e) {
    const contentId = e.currentTarget.dataset.contentid;
    console.log('编辑内容，contentId:', contentId);
    this.fetchContentDetails(contentId);
  },

  // 打开编辑表单
  openEditForm(content = null) {
    if (content) {
      this.setData({
        editingContent: content,
        showEditForm: true
      });
      // 处理类型选择
      const typeIndex = this.data.typeOptions.findIndex(option => option.value === content.type);
      if (typeIndex !== -1) {
        this.setData({
          typeIndex,
          selectedType: this.data.typeOptions[typeIndex]
        });
      }
    } else {
      this.setData({
        showEditForm: true,
        editingContent: {
          title: '',
          content: '',
          summary: '',
          type: 'announcement',
          author: '系统'
        },
        dateValue: '',
        timeValue: '',
        typeIndex: 0,
        selectedType: { value: 'announcement', label: '公告' }
      });
    }
  },

  // 关闭编辑表单
  closeEditForm() {
    this.setData({
      showEditForm: false
    });
  },

  // 获取内容详情
  async fetchContentDetails(contentId) {
    try {
      this.setData({ loading: true });
      
      console.log('获取内容详情，contentId:', contentId);
      
      // 调用云函数获取内容详情
      const { result } = await wx.cloud.callFunction({
        name: 'getContentById',
        data: {
          contentId: contentId
        }
      });
      
      console.log('获取内容详情结果:', result);
      
      if (result.success) {
        this.openEditForm(result.data);
      } else {
        console.error('获取内容详情失败:', result.message);
        wx.showToast({
          title: '获取内容详情失败: ' + (result.message || '未知错误'),
          icon: 'none'
        });
      }
    } catch (error) {
      console.error('获取内容详情失败:', error);
      wx.showToast({
        title: '获取内容详情失败: ' + error.message,
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  // 处理输入
  handleInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({
      [`editingContent.${field}`]: e.detail.value
    });
  },

  // 处理类型变更
  handleTypeChange(e) {
    const index = e.detail.value;
    const selectedType = this.data.typeOptions[index];
    this.setData({
      typeIndex: index,
      selectedType: selectedType,
      'editingContent.type': selectedType.value
    });
  },

  // 处理日期选择
  // 处理图片上传
  handleUploadImage() {
    wx.chooseImage({
      count: 1,
      sizeType: ['original', 'compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePaths = res.tempFilePaths;
        wx.showLoading({ title: '上传中...' });
        
        // 这里可以添加图片上传到云存储的逻辑
        // 暂时直接使用临时文件路径
        this.setData({
          'editingContent.coverImage': tempFilePaths[0]
        });
        
        wx.hideLoading();
        wx.showToast({ title: '上传成功' });
      },
      fail: () => {
        wx.showToast({ title: '上传失败', icon: 'none' });
      }
    });
  },

  // 处理保存
  async handleSave() {
    const { editingContent } = this.data;
    
    // 表单验证
    if (!editingContent.title) {
      wx.showToast({
        title: '请输入标题',
        icon: 'none'
      });
      return;
    }
    
    if (!editingContent.content) {
      wx.showToast({
        title: '请输入内容',
        icon: 'none'
      });
      return;
    }
    
    try {
      this.setData({ loading: true });
      
      // 调用云函数保存内容
      const { result } = await wx.cloud.callFunction({
        name: editingContent._id ? 'updateContent' : 'createContent',
        data: {
          ...editingContent,
          contentId: editingContent._id
        }
      });
      
      if (result.success) {
        wx.showToast({
          title: editingContent._id ? '更新成功' : '发布成功',
          icon: 'success'
        });
        // 关闭编辑表单
        this.closeEditForm();
        // 重新获取内容列表
        this.fetchContents(true);
      } else {
        wx.showToast({
          title: editingContent._id ? '更新失败' : '发布失败',
          icon: 'none'
        });
      }
    } catch (error) {
      console.error('保存内容失败:', error);
      wx.showToast({
        title: '操作失败',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  handleDeleteContent(e) {
    const contentId = e.currentTarget.dataset.contentid;
    console.log('删除内容，contentId:', contentId);
    
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这篇内容吗？此操作不可恢复。',
      success: async (res) => {
        if (res.confirm) {
          try {
            wx.showLoading({ title: '处理中...' });
            
            const { result } = await wx.cloud.callFunction({
              name: 'deleteContent',
              data: {
                contentId
              }
            });

            if (result.success) {
              // 从本地列表中移除
              const updatedContents = this.data.contents.filter(content => content._id !== contentId);
              this.setData({ contents: updatedContents, filteredContents: updatedContents });
              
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
            console.error('删除内容失败:', error);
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

  handleViewDetails(e) {
    const contentId = e.currentTarget.dataset.contentid;
    console.log('查看内容详情，contentId:', contentId);
    wx.navigateTo({
      url: `/pages/admin/content-detail/content-detail?contentId=${contentId}`
    });
  },

  getTypeText(type) {
    const typeMap = {
      'announcement': '公告',
      'news': '新闻'
    };
    return typeMap[type] || type;
  },

  getTypeClass(type) {
    return type;
  },

  formatTime(timestamp) {
    if (!timestamp) return '未知';
    const date = new Date(timestamp);
    return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.fetchContents();
    }
  },

  onPullDownRefresh() {
    this.fetchContents(true);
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

});