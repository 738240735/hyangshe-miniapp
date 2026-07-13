// utils/i18n.js
const CacheManager = require('./cache.js');

/**
 * 国际化工具类
 * 提供多语言支持功能
 */
const I18n = {
  // 语言包
  langPack: {
    zh: {
      common: {
        confirm: '确定',
        cancel: '取消',
        save: '保存',
        delete: '删除',
        edit: '编辑',
        add: '添加',
        back: '返回',
        loading: '加载中...',
        success: '操作成功',
        error: '操作失败',
        warning: '警告',
        info: '提示',
        search: '搜索',
        submit: '提交',
        reset: '重置',
        login: '登录',
        logout: '退出登录',
        register: '注册',
        password: '密码',
        phone: '手机号',
        username: '用户名',
        nickname: '昵称',
        realName: '真实姓名',
        sex: '性别',
        age: '年龄',
        address: '地址',
        phoneNumber: '电话号码',
        email: '邮箱',
        idCard: '身份证号',
        birthday: '出生日期',
        role: '角色',
        status: '状态',
        time: '时间',
        date: '日期',
        amount: '金额',
        type: '类型',
        description: '描述',
        content: '内容',
        title: '标题',
        message: '消息',
        notification: '通知',
        unread: '未读',
        read: '已读',
        all: '全部',
        none: '无',
        normal: '正常',
        abnormal: '异常',
        pending: '待处理',
        completed: '已完成',
        cancelled: '已取消',
        success: '成功',
        failed: '失败',
        processing: '处理中'
      },
      pages: {
        index: {
          title: '首页',
          welcome: '欢迎使用慧养社',
          lifeService: '生活服务',
          healthManagement: '健康管理',
          community: '社区互动',
          emergency: '紧急求助',
          notice: '公告通知',
          activity: '社区活动'
        },
        profile: {
          title: '我的',
          userInfo: '用户信息',
          bindingCode: '生成绑定邀请码',
          settings: '系统设置',
          adminEntry: '管理员入口',
          notifications: '消息通知',
          about: '关于我们',
          privacy: '隐私政策',
          logout: '退出登录',
          deleteAccount: '注销账号',
          fontsize: '字体大小',
          small: '小',
          medium: '中',
          large: '大'
        },
        admin: {
          dashboard: '概览',
          orders: '订单管理',
          users: '用户管理',
          content: '内容管理',
          emergencies: '紧急求助',
          help: '求助管理',
          admins: '管理员管理',
          profile: '个人中心',
          analytics: '数据统计',
          login: '管理员登录',
          username: '用户名',
          password: '密码',
          remember: '记住密码',
          forgetPassword: '忘记密码',
          loginSuccess: '登录成功',
          loginFailed: '登录失败',
          invalidCredentials: '用户名或密码错误',
          totalUsers: '总用户数',
          totalOrders: '总订单数',
          totalActivities: '总活动数',
          totalHelpPosts: '总求助数',
          userGrowth: '用户增长趋势',
          orderType: '订单类型分布',
          activityParticipation: '活动参与情况',
          recentOrders: '最近订单',
          orderId: '订单号',
          user: '用户',
          amount: '金额',
          createTime: '创建时间'
        },
        services: {
          lifeService: '生活服务',
          healthManagement: '健康管理',
          community: '社区互动',
          noticeDetail: '公告详情',
          serviceTypes: '服务类型',
          serviceList: '服务列表',
          serviceDetail: '服务详情',
          booking: '预约',
          price: '价格',
          duration: '时长',
          provider: '服务提供商',
          rating: '评分',
          reviews: '评价',
          description: '服务描述',
          bookingSuccess: '预约成功',
          bookingFailed: '预约失败'
        },
        notifications: {
          title: '消息通知',
          noMessages: '暂无消息',
          markAllRead: '全部已读',
          markRead: '标记为已读',
          deleteMessage: '删除消息',
          confirmDelete: '确定要删除这条消息吗？',
          messageDeleted: '消息已删除',
          messageRead: '已标记为已读',
          allRead: '全部已标记为已读'
        }
      }
    },
    en: {
      common: {
        confirm: 'Confirm',
        cancel: 'Cancel',
        save: 'Save',
        delete: 'Delete',
        edit: 'Edit',
        add: 'Add',
        back: 'Back',
        loading: 'Loading...',
        success: 'Success',
        error: 'Error',
        warning: 'Warning',
        info: 'Info',
        search: 'Search',
        submit: 'Submit',
        reset: 'Reset',
        login: 'Login',
        logout: 'Logout',
        register: 'Register',
        password: 'Password',
        phone: 'Phone',
        username: 'Username',
        nickname: 'Nickname',
        realName: 'Real Name',
        sex: 'Gender',
        age: 'Age',
        address: 'Address',
        phoneNumber: 'Phone Number',
        email: 'Email',
        idCard: 'ID Card',
        birthday: 'Birthday',
        role: 'Role',
        status: 'Status',
        time: 'Time',
        date: 'Date',
        amount: 'Amount',
        type: 'Type',
        description: 'Description',
        content: 'Content',
        title: 'Title',
        message: 'Message',
        notification: 'Notification',
        unread: 'Unread',
        read: 'Read',
        all: 'All',
        none: 'None',
        normal: 'Normal',
        abnormal: 'Abnormal',
        pending: 'Pending',
        completed: 'Completed',
        cancelled: 'Cancelled',
        success: 'Success',
        failed: 'Failed',
        processing: 'Processing'
      },
      pages: {
        index: {
          title: 'Home',
          welcome: 'Welcome to Hui Yang She',
          lifeService: 'Life Services',
          healthManagement: 'Health Management',
          community: 'Community',
          emergency: 'Emergency Help',
          notice: 'Announcements',
          activity: 'Community Activities'
        },
        profile: {
          title: 'Profile',
          userInfo: 'User Info',
          bindingCode: 'Generate Binding Code',
          settings: 'System Settings',
          adminEntry: 'Admin Entry',
          notifications: 'Notifications',
          about: 'About Us',
          privacy: 'Privacy Policy',
          logout: 'Logout',
          deleteAccount: 'Delete Account',
          fontsize: 'Font Size',
          small: 'Small',
          medium: 'Medium',
          large: 'Large'
        },
        admin: {
          dashboard: 'Dashboard',
          orders: 'Order Management',
          users: 'User Management',
          content: 'Content Management',
          emergencies: 'Emergency Help',
          help: 'Help Management',
          admins: 'Admin Management',
          profile: 'Profile',
          analytics: 'Analytics',
          login: 'Admin Login',
          username: 'Username',
          password: 'Password',
          remember: 'Remember Password',
          forgetPassword: 'Forgot Password',
          loginSuccess: 'Login Success',
          loginFailed: 'Login Failed',
          invalidCredentials: 'Invalid username or password',
          totalUsers: 'Total Users',
          totalOrders: 'Total Orders',
          totalActivities: 'Total Activities',
          totalHelpPosts: 'Total Help Posts',
          userGrowth: 'User Growth Trend',
          orderType: 'Order Type Distribution',
          activityParticipation: 'Activity Participation',
          recentOrders: 'Recent Orders',
          orderId: 'Order ID',
          user: 'User',
          amount: 'Amount',
          createTime: 'Create Time'
        },
        services: {
          lifeService: 'Life Services',
          healthManagement: 'Health Management',
          community: 'Community',
          noticeDetail: 'Notice Detail',
          serviceTypes: 'Service Types',
          serviceList: 'Service List',
          serviceDetail: 'Service Detail',
          booking: 'Booking',
          price: 'Price',
          duration: 'Duration',
          provider: 'Service Provider',
          rating: 'Rating',
          reviews: 'Reviews',
          description: 'Description',
          bookingSuccess: 'Booking Success',
          bookingFailed: 'Booking Failed'
        },
        notifications: {
          title: 'Notifications',
          noMessages: 'No messages',
          markAllRead: 'Mark All Read',
          markRead: 'Mark as Read',
          deleteMessage: 'Delete Message',
          confirmDelete: 'Are you sure to delete this message?',
          messageDeleted: 'Message deleted',
          messageRead: 'Marked as read',
          allRead: 'All marked as read'
        }
      }
    }
  },

  /**
   * 获取当前语言
   * @returns {string} 当前语言代码
   */
  getCurrentLanguage() {
    try {
      return CacheManager.get('currentLanguage', 'zh');
    } catch (error) {
      console.error('获取当前语言失败', error);
      return 'zh';
    }
  },

  /**
   * 设置当前语言
   * @param {string} lang - 语言代码
   */
  setCurrentLanguage(lang) {
    try {
      if (this.langPack[lang]) {
        CacheManager.set('currentLanguage', lang);
      }
    } catch (error) {
      console.error('设置当前语言失败', error);
    }
  },

  /**
   * 获取翻译文本
   * @param {string} key - 文本键
   * @param {object} options - 选项
   * @returns {string} 翻译后的文本
   */
  t(key, options = {}) {
    try {
      const lang = this.getCurrentLanguage();
      const langData = this.langPack[lang];
      
      if (!langData) {
        return key;
      }
      
      // 解析键路径
      const keys = key.split('.');
      let value = langData;
      
      for (const k of keys) {
        if (value[k] === undefined) {
          return key;
        }
        value = value[k];
      }
      
      // 替换占位符
      if (typeof value === 'string' && options) {
        return value.replace(/\{\{([^}]+)\}\}/g, (match, placeholder) => {
          return options[placeholder] || match;
        });
      }
      
      return value;
    } catch (error) {
      console.error('翻译失败', error);
      return key;
    }
  },

  /**
   * 获取支持的语言列表
   * @returns {array} 语言列表
   */
  getSupportedLanguages() {
    return Object.keys(this.langPack).map(lang => ({
      code: lang,
      name: lang === 'zh' ? '中文' : lang === 'en' ? 'English' : lang
    }));
  }
};

module.exports = I18n;