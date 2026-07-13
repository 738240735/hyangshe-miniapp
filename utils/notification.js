// utils/notification.js
const CacheManager = require('./cache.js');

/**
 * 消息通知工具类
 * 提供消息的发送、接收和管理功能
 */
const Notification = {
  /**
   * 获取未读消息数量
   * @returns {number} 未读消息数量
   */
  getUnreadCount() {
    try {
      const unreadCount = CacheManager.get('unreadNotificationCount', 0);
      return unreadCount;
    } catch (error) {
      console.error('获取未读消息数量失败', error);
      return 0;
    }
  },

  /**
   * 设置未读消息数量
   * @param {number} count - 未读消息数量
   */
  setUnreadCount(count) {
    try {
      CacheManager.set('unreadNotificationCount', count);
    } catch (error) {
      console.error('设置未读消息数量失败', error);
    }
  },

  /**
   * 增加未读消息数量
   * @param {number} increment - 增加的数量
   */
  incrementUnreadCount(increment = 1) {
    try {
      const currentCount = this.getUnreadCount();
      const newCount = currentCount + increment;
      this.setUnreadCount(newCount);
    } catch (error) {
      console.error('增加未读消息数量失败', error);
    }
  },

  /**
   * 重置未读消息数量
   */
  resetUnreadCount() {
    try {
      this.setUnreadCount(0);
    } catch (error) {
      console.error('重置未读消息数量失败', error);
    }
  },

  /**
   * 保存消息到本地
   * @param {array} messages - 消息数组
   */
  saveMessages(messages) {
    try {
      CacheManager.set('notifications', messages, 7 * 24 * 60 * 60);
    } catch (error) {
      console.error('保存消息失败', error);
    }
  },

  /**
   * 获取本地消息
   * @returns {array} 消息数组
   */
  getMessages() {
    try {
      const messages = CacheManager.get('notifications', []);
      return messages;
    } catch (error) {
      console.error('获取消息失败', error);
      return [];
    }
  },

  /**
   * 添加新消息
   * @param {object} message - 消息对象
   */
  addMessage(message) {
    try {
      const messages = this.getMessages();
      messages.unshift(message); // 添加到数组开头
      // 限制消息数量，只保留最近50条
      if (messages.length > 50) {
        messages.splice(50);
      }
      this.saveMessages(messages);
      // 增加未读消息数量
      this.incrementUnreadCount();
    } catch (error) {
      console.error('添加消息失败', error);
    }
  },

  /**
   * 标记消息为已读
   * @param {string} messageId - 消息ID
   */
  markAsRead(messageId) {
    try {
      const messages = this.getMessages();
      const updatedMessages = messages.map(message => {
        if (message.id === messageId) {
          return { ...message, read: true };
        }
        return message;
      });
      this.saveMessages(updatedMessages);
      // 更新未读消息数量
      const unreadCount = updatedMessages.filter(message => !message.read).length;
      this.setUnreadCount(unreadCount);
    } catch (error) {
      console.error('标记消息为已读失败', error);
    }
  },

  /**
   * 标记所有消息为已读
   */
  markAllAsRead() {
    try {
      const messages = this.getMessages();
      const updatedMessages = messages.map(message => ({
        ...message,
        read: true
      }));
      this.saveMessages(updatedMessages);
      this.resetUnreadCount();
    } catch (error) {
      console.error('标记所有消息为已读失败', error);
    }
  },

  /**
   * 删除消息
   * @param {string} messageId - 消息ID
   */
  deleteMessage(messageId) {
    try {
      const messages = this.getMessages();
      const updatedMessages = messages.filter(message => message.id !== messageId);
      this.saveMessages(updatedMessages);
      // 更新未读消息数量
      const unreadCount = updatedMessages.filter(message => !message.read).length;
      this.setUnreadCount(unreadCount);
    } catch (error) {
      console.error('删除消息失败', error);
    }
  },

  /**
   * 清空所有消息
   */
  clearMessages() {
    try {
      CacheManager.remove('notifications');
      this.resetUnreadCount();
    } catch (error) {
      console.error('清空消息失败', error);
    }
  },

  /**
   * 发送本地通知
   * @param {object} options - 通知选项
   */
  sendLocalNotification(options) {
    try {
      wx.showLocalNotification({
        title: options.title,
        content: options.content,
        payload: options.payload || {},
        success: options.success,
        fail: options.fail
      });
    } catch (error) {
      console.error('发送本地通知失败', error);
    }
  },

  /**
   * 发送模板消息
   * @param {object} data - 模板消息数据
   * @returns {Promise} 发送结果
   */
  async sendTemplateMessage(data) {
    try {
      const res = await wx.cloud.callFunction({
        name: 'sendTemplateMessage',
        data: data
      });
      return res.result;
    } catch (error) {
      console.error('发送模板消息失败', error);
      throw error;
    }
  }
};

module.exports = Notification;