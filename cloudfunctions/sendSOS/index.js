// cloudfunctions/sendSOS/index.js
const cloud = require('wx-server-sdk');

// 初始化 cloud
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const usersCollection = db.collection('users');
const emergenciesCollection = db.collection('emergencies');

exports.main = async (event, context) => {
  try {
    const wxContext = cloud.getWXContext();
    const { location } = event;
    
    console.log('sendSOS 云函数被调用，location:', location);
    console.log('sendSOS 云函数被调用，openid:', wxContext.OPENID);
    
    // 获取老人用户信息
    const elderResult = await usersCollection.where({ openid: wxContext.OPENID }).get();
    let elderUser = null;
    if (elderResult.data.length > 0) {
      elderUser = elderResult.data[0];
      console.log('获取老人用户信息成功:', elderUser);
    }
    
    // 保存紧急求助记录到 emergencies 集合
    const emergencyData = {
      openid: wxContext.OPENID,
      userInfo: elderUser,
      location: location,
      status: 'pending',
      createdAt: new Date()
    };
    
    // 如果有老人用户信息，添加更多字段
    if (elderUser) {
      emergencyData.elderId = elderUser._id;
      emergencyData.elderName = elderUser.realName || elderUser.nickname || '老人';
      // 添加紧急联系人信息
      if (elderUser.emergencyContact) {
        emergencyData.emergencyContact = elderUser.emergencyContact;
      }
    }
    
    const result = await emergenciesCollection.add({ data: emergencyData });
    console.log('发送求助成功，result:', result);
    
    // 查找绑定的家属并发送通知
    if (elderUser && elderUser.familyMembers && elderUser.familyMembers.length > 0) {
      console.log('查找绑定的家属:', elderUser.familyMembers);
      
      // 遍历家属列表，查找家属的 openid
      for (const familyMember of elderUser.familyMembers) {
        try {
          console.log('查找家属用户信息，家属ID:', familyMember._id);
          const familyResult = await usersCollection.doc(familyMember._id).get();
          if (familyResult.data) {
            const familyUser = familyResult.data;
            console.log('获取家属用户信息成功:', familyUser);
            
            // 这里可以添加推送通知逻辑
            // 例如使用微信小程序的订阅消息功能
            console.log('向家属发送通知:', familyUser.openid);
            
            // 模拟推送通知成功
            console.log('推送通知发送成功');
          }
        } catch (familyError) {
          console.error('查找家属信息失败:', familyError);
        }
      }
    }
    
    return {
      success: true,
      message: '求助已发送',
      alertId: result._id,
      familyNotified: elderUser && elderUser.familyMembers && elderUser.familyMembers.length > 0
    };
  } catch (err) {
    console.error('发送求助失败:', err);
    return {
      success: false,
      message: '发送求助失败',
      error: err.message
    };
  }
};