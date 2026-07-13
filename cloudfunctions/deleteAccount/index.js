// cloudfunctions/deleteAccount/index.js
const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

// 集合引用
const usersCollection = db.collection('users');
const healthRecordsCollection = db.collection('healthRecords');
const medicationsCollection = db.collection('medications');
const ordersCollection = db.collection('orders');
const helpPostsCollection = db.collection('helpPosts');
const emergenciesCollection = db.collection('emergencies');
const activityParticipantsCollection = db.collection('activityParticipants');

exports.main = async (event, context) => {
  try {
    const wxContext = cloud.getWXContext();
    const openid = wxContext.OPENID;
    
    if (!openid) {
      return {
        success: false,
        message: '获取用户信息失败'
      };
    }
    
    // 1. 获取用户信息，用于后续删除关联数据
    const userResult = await usersCollection.where({ openid }).get();
    if (userResult.data.length === 0) {
      return {
        success: false,
        message: '用户不存在'
      };
    }
    
    const user = userResult.data[0];
    const userId = user._id;
    
    // 2. 删除用户的健康记录
    await healthRecordsCollection.where({ userId }).remove();
    
    // 3. 删除用户的用药记录
    await medicationsCollection.where({ userId }).remove();
    
    // 4. 删除用户的订单
    await ordersCollection.where({ userId }).remove();
    
    // 5. 删除用户的求助帖子
    await helpPostsCollection.where({ userId }).remove();
    
    // 6. 删除用户的紧急求助记录
    await emergenciesCollection.where({ userId }).remove();
    
    // 7. 删除用户的活动报名记录
    await activityParticipantsCollection.where({ openid }).remove();
    
    // 8. 删除用户本身
    await usersCollection.doc(userId).remove();
    
    return {
      success: true,
      message: '账号注销成功'
    };
  } catch (error) {
    console.error('注销账号失败:', error);
    return {
      success: false,
      message: '注销账号失败',
      error: error.message
    };
  }
};