// 管理员底部导航栏组件
Component({
  properties: {
    activeTab: {
      type: String,
      value: 'dashboard'
    },
    adminInfo: {
      type: Object,
      value: {}
    }
  },

  methods: {
    // 检查是否有权限
    hasPermission(permission) {
      const { adminInfo } = this.properties;
      console.log('检查权限:', permission, 'adminInfo:', adminInfo);
      
      // 超级管理员（role_type=0）拥有所有权限
      if (adminInfo && adminInfo.role_type === 0) {
        console.log('超级管理员，拥有所有权限');
        return true;
      }
      
      // 检查是否有permissions字段
      if (adminInfo && adminInfo.permissions) {
        const hasPerm = adminInfo.permissions.includes(permission);
        console.log('根据permissions字段检查权限:', permission, hasPerm);
        return hasPerm;
      }
      
      // 如果没有permissions字段，根据role_type判断
      if (adminInfo) {
        console.log('根据role_type判断权限:', adminInfo.role_type);
        switch (adminInfo.role_type) {
          case 0: // 超级管理员
            return true;
          case 1: // 商家总管
            return ['dashboard', 'orders', 'products'].includes(permission);
          case 2: // 运营客服
            return ['dashboard', 'content'].includes(permission);
          case 3: // 护理主管
            return ['dashboard', 'users', 'health'].includes(permission);
          case 4: // 工作人员
            return ['dashboard', 'emergencies'].includes(permission);
          default:
            return permission === 'dashboard';
        }
      }
      
      // 默认只显示概览
      console.log('默认只显示概览');
      return permission === 'dashboard';
    },

    // 切换导航
    switchTab(e) {
      const tab = e.currentTarget.dataset.tab;
      
      // 检查权限
      if (!this.hasPermission(tab)) {
        wx.showToast({
          title: '权限不足',
          icon: 'none'
        });
        return;
      }

      // 触发切换事件
      this.triggerEvent('tabChange', { tab });

      // 跳转到对应页面
      const urlMap = {
        'dashboard': '../dashboard/dashboard',
        'orders': '../orders/orders',
        'emergencies': '../emergencies/emergencies',
        'health': '../health-management/health-management',
        'users': '../users/users',
        'sub-admins': '../sub-admins/sub-admins',
        'content': '../content/content'
      };

      if (urlMap[tab]) {
        wx.redirectTo({
          url: urlMap[tab]
        });
      }
    }
  }
});
