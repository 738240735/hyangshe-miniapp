// pages/notifications/notifications.js
const Notification = require('../../utils/notification.js');
const I18n = require('../../utils/i18n.js');

Page({
  data: {
    messages: [],
    showDetail: false,
    currentMessage: {},
    i18n: {}
  },

  onLoad() {
    this.initI18n();
    this.loadMessages();
  },

  // 初始化i18n数据
  initI18n() {
    this.setData({
      i18n: {
        title: I18n.t('pages.notifications.title'),
        markAllRead: I18n.t('pages.notifications.markAllRead'),
        noMessages: I18n.t('pages.notifications.noMessages'),
        markRead: I18n.t('pages.notifications.markRead'),
        deleteMessage: I18n.t('pages.notifications.deleteMessage'),
        confirmDelete: I18n.t('pages.notifications.confirmDelete'),
        messageDeleted: I18n.t('pages.notifications.messageDeleted'),
        messageRead: I18n.t('pages.notifications.messageRead'),
        allRead: I18n.t('pages.notifications.allRead')
      }
    });
  },

  onShow() {
    this.loadMessages();
  },

  // 加载消息
  loadMessages() {
    const messages = Notification.getMessages();
    this.setData({ messages });
  },

  // 返回上一页
  goBack() {
    wx.navigateBack();
  },

  // 查看消息详情
  viewMessageDetail(e) {
    const messageId = e.currentTarget.dataset.id;
    const message = this.data.messages.find(msg => msg.id === messageId);
    if (message) {
      this.setData({ currentMessage: message, showDetail: true });
      // 标记为已读
      Notification.markAsRead(messageId);
      // 重新加载消息
      this.loadMessages();
    }
  },

  // 关闭详情弹窗
  closeDetail() {
    this.setData({ showDetail: false, currentMessage: {} });
  },

  // 阻止事件冒泡
  stopPropagation() {
    // 防止点击弹窗内容时关闭弹窗
  },

  // 标记为已读
  markAsRead() {
    const messageId = this.data.currentMessage.id;
    if (messageId) {
      Notification.markAsRead(messageId);
      this.loadMessages();
      wx.showToast({ title: this.data.i18n.messageRead, icon: 'success' });
    }
  },

  // 标记所有为已读
  markAllAsRead() {
    Notification.markAllAsRead();
    this.loadMessages();
    wx.showToast({ title: this.data.i18n.allRead, icon: 'success' });
  },

  // 删除消息
  deleteMessage() {
    const messageId = this.data.currentMessage.id;
    if (messageId) {
      wx.showModal({
        title: I18n.t('common.confirm'),
        content: this.data.i18n.confirmDelete,
        success: (res) => {
          if (res.confirm) {
            Notification.deleteMessage(messageId);
            this.loadMessages();
            this.closeDetail();
            wx.showToast({ title: this.data.i18n.messageDeleted, icon: 'success' });
          }
        }
      });
    }
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadMessages();
    wx.stopPullDownRefresh();
  }
});