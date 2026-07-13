// pages/settings/settings.js

Page({
  data: {
    userInfo: {},
    emergencyContact: {},
    address: '',
    showEditForm: false,
    editType: '',
    tempNickname: '',
    tempUserInfo: {},
    tempEmergencyContact: {},
    tempAddress: '',
    tempOtherInfo: {},
    tempMedicalRecord: '',
    fontSize: 'medium'
  },

  onLoad() {
    const app = getApp();
    this.setData({
      userInfo: app.globalData.userInfo || {},
      fontSize: app.globalData.fontSize || 'medium'
    });
    this.loadUserInfo();
  },

  onShow() {
    const app = getApp();
    this.setData({
      fontSize: app.globalData.fontSize || 'medium'
    });
  },

  // 加载用户信息
  loadUserInfo() {
    const app = getApp();
    const userInfo = app.globalData.userInfo;
    if (userInfo) {
      this.setData({
        userInfo: userInfo,
        emergencyContact: userInfo.emergencyContact || {},
        address: userInfo.address || ''
      });
    }
  },



  // 显示编辑表单
  showEditForm(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({
      showEditForm: true,
      editType: type
    });

    // 初始化临时数据
    switch (type) {
      case 'nickname':
        this.setData({
          tempNickname: this.data.userInfo.nickname || ''
        });
        break;
      case 'userInfo':
        this.setData({
          tempUserInfo: {
            realName: this.data.userInfo.realName || ''
          }
        });
        break;
      case 'emergencyContact':
        this.setData({
          tempEmergencyContact: {
            name: this.data.emergencyContact.name || '',
            phone: this.data.emergencyContact.phone || ''
          }
        });
        break;
      case 'address':
        this.setData({
          tempAddress: this.data.address || ''
        });
        break;
      case 'otherInfo':
        this.setData({
          tempOtherInfo: {
            gender: this.data.userInfo.gender || '',
            age: this.data.userInfo.age || ''
          }
        });
        break;
      case 'medicalRecord':
        this.setData({
          tempMedicalRecord: this.data.userInfo.medicalRecord || ''
        });
        break;
    }
  },

  // 隐藏编辑表单
  hideEditForm() {
    this.setData({
      showEditForm: false
    });
  },

  // 输入昵称
  inputNickname(e) {
    this.setData({
      tempNickname: e.detail.value
    });
  },

  // 输入真实姓名
  inputRealName(e) {
    this.setData({
      'tempUserInfo.realName': e.detail.value
    });
  },

  // 输入联系人姓名
  inputContactName(e) {
    this.setData({
      'tempEmergencyContact.name': e.detail.value
    });
  },

  // 输入联系人电话
  inputContactPhone(e) {
    this.setData({
      'tempEmergencyContact.phone': e.detail.value
    });
  },

  // 输入地址
  inputAddress(e) {
    this.setData({
      tempAddress: e.detail.value
    });
  },

  // 选择性别
  selectGender(e) {
    this.setData({
      'tempOtherInfo.gender': e.currentTarget.dataset.gender
    });
  },

  // 输入年龄
  inputAge(e) {
    this.setData({
      'tempOtherInfo.age': e.detail.value
    });
  },

  // 输入病历信息
  inputMedicalRecord(e) {
    this.setData({
      tempMedicalRecord: e.detail.value
    });
  },

  // 保存昵称
  saveNickname() {
    const app = getApp();
    const userId = app.globalData.userInfo._id;
    const nickname = this.data.tempNickname;

    if (!nickname) {
      wx.showToast({ title: '请输入昵称', icon: 'none' });
      return;
    }

    wx.cloud.callFunction({
      name: 'updateUserInfo',
      data: {
        userId: userId,
        nickname: nickname,
        action: 'updateNickname'
      }
    }).then(res => {
      if (res.result.success) {
        wx.showToast({ title: '保存成功', icon: 'success' });
        app.globalData.userInfo.nickname = nickname;
        this.setData({
          userInfo: app.globalData.userInfo,
          showEditForm: false
        });
      } else {
        wx.showToast({ title: '保存失败', icon: 'none' });
      }
    }).catch(() => {
      wx.showToast({ title: '网络错误', icon: 'none' });
    });
  },

  // 保存真实姓名
  saveUserInfo() {
    const app = getApp();
    const userId = app.globalData.userInfo._id;
    const realName = this.data.tempUserInfo.realName;

    if (!realName) {
      wx.showToast({ title: '请输入真实姓名', icon: 'none' });
      return;
    }

    wx.cloud.callFunction({
      name: 'updateUserInfo',
      data: {
        userId: userId,
        realName: realName,
        action: 'updateUserInfo'
      }
    }).then(res => {
      if (res.result.success) {
        wx.showToast({ title: '保存成功', icon: 'success' });
        app.globalData.userInfo.realName = realName;
        this.setData({
          userInfo: app.globalData.userInfo,
          showEditForm: false
        });
      } else {
        wx.showToast({ title: '保存失败', icon: 'none' });
      }
    }).catch(() => {
      wx.showToast({ title: '网络错误', icon: 'none' });
    });
  },

  // 保存紧急联系人
  saveEmergencyContact() {
    const app = getApp();
    const userId = app.globalData.userInfo._id;
    const emergencyContact = this.data.tempEmergencyContact;

    if (!emergencyContact.name || !emergencyContact.phone) {
      wx.showToast({ title: '请填写完整的联系人信息', icon: 'none' });
      return;
    }

    wx.cloud.callFunction({
      name: 'updateUserInfo',
      data: {
        userId: userId,
        emergencyContact: emergencyContact,
        action: 'updateEmergencyContact'
      }
    }).then(res => {
      if (res.result.success) {
        wx.showToast({ title: '保存成功', icon: 'success' });
        app.globalData.userInfo.emergencyContact = emergencyContact;
        this.setData({
          userInfo: app.globalData.userInfo,
          emergencyContact: emergencyContact,
          showEditForm: false
        });
      } else {
        wx.showToast({ title: '保存失败', icon: 'none' });
      }
    }).catch(() => {
      wx.showToast({ title: '网络错误', icon: 'none' });
    });
  },

  // 保存地址
  saveAddress() {
    const app = getApp();
    const userId = app.globalData.userInfo._id;
    const address = this.data.tempAddress;

    wx.cloud.callFunction({
      name: 'updateUserInfo',
      data: {
        userId: userId,
        address: address,
        action: 'updateAddress'
      }
    }).then(res => {
      if (res.result.success) {
        wx.showToast({ title: '保存成功', icon: 'success' });
        app.globalData.userInfo.address = address;
        this.setData({
          userInfo: app.globalData.userInfo,
          address: address,
          showEditForm: false
        });
      } else {
        wx.showToast({ title: '保存失败', icon: 'none' });
      }
    }).catch(() => {
      wx.showToast({ title: '网络错误', icon: 'none' });
    });
  },

  // 保存其他信息
  saveOtherInfo() {
    const app = getApp();
    const userId = app.globalData.userInfo._id;
    const otherInfo = this.data.tempOtherInfo;

    wx.cloud.callFunction({
      name: 'updateUserInfo',
      data: {
        userId: userId,
        gender: otherInfo.gender,
        age: otherInfo.age,
        action: 'updateOtherInfo'
      }
    }).then(res => {
      if (res.result.success) {
        wx.showToast({ title: '保存成功', icon: 'success' });
        app.globalData.userInfo.gender = otherInfo.gender;
        app.globalData.userInfo.age = otherInfo.age;
        this.setData({
          userInfo: app.globalData.userInfo,
          showEditForm: false
        });
      } else {
        wx.showToast({ title: '保存失败', icon: 'none' });
      }
    }).catch(() => {
      wx.showToast({ title: '网络错误', icon: 'none' });
    });
  },

  // 保存病历信息
  saveMedicalRecord() {
    const app = getApp();
    const userId = app.globalData.userInfo._id;
    const medicalRecord = this.data.tempMedicalRecord;

    wx.cloud.callFunction({
      name: 'updateUserInfo',
      data: {
        userId: userId,
        medicalRecord: medicalRecord,
        action: 'updateMedicalRecord'
      }
    }).then(res => {
      if (res.result.success) {
        wx.showToast({ title: '保存成功', icon: 'success' });
        app.globalData.userInfo.medicalRecord = medicalRecord;
        this.setData({
          userInfo: app.globalData.userInfo,
          showEditForm: false
        });
      } else {
        wx.showToast({ title: '保存失败', icon: 'none' });
      }
    }).catch(() => {
      wx.showToast({ title: '网络错误', icon: 'none' });
    });
  },

  // 下拉刷新处理
  onPullDownRefresh() {
    this.loadUserInfo();
    // 停止下拉刷新动画
    setTimeout(() => {
      wx.stopPullDownRefresh();
    }, 1000);
  },

});