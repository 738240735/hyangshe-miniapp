// 删除用户云函数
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
    console.log('删除用户请求:', event);
    const { userId } = event;
    
    if (!userId) {
      return {
        success: false,
        message: '用户ID不能为空'
      };
    }
    
    // 检查用户是否存在
    console.log('检查用户是否存在，ID:', userId);
    const userResult = await usersCollection.doc(userId).get();
    console.log('用户查询结果:', userResult);
    
    if (!userResult.data) {
      return {
        success: false,
        message: '用户不存在'
      };
    }
    
    const user = userResult.data;
    const openid = user.openid;
    
    // 1. 删除用户的健康记录（基于 openid，因为健康记录只存储 openid）
    if (openid) {
      console.log('删除用户的健康记录，openid:', openid);
      await healthRecordsCollection.where({ openid }).remove();
    }
    // 同时尝试基于 userId 删除，以防某些记录也存储了 userId
    console.log('删除用户的健康记录，userId:', userId);
    await healthRecordsCollection.where({ userId }).remove();
    
    // 2. 删除用户的用药记录（基于 openid，因为用药记录只存储 openid）
    if (openid) {
      console.log('删除用户的用药记录，openid:', openid);
      await medicationsCollection.where({ openid }).remove();
    }
    // 同时尝试基于 userId 删除，以防某些记录也存储了 userId
    console.log('删除用户的用药记录，userId:', userId);
    await medicationsCollection.where({ userId }).remove();
    
    // 3. 删除用户的订单（同时基于 userId 和 openid）
    console.log('删除用户的订单，userId:', userId);
    await ordersCollection.where({ userId }).remove();
    if (openid) {
      console.log('删除用户的订单，openid:', openid);
      await ordersCollection.where({ openid }).remove();
    }
    
    // 4. 删除用户的求助帖子（同时基于 userId 和 openid）
    console.log('删除用户的求助帖子，userId:', userId);
    await helpPostsCollection.where({ userId }).remove();
    if (openid) {
      console.log('删除用户的求助帖子，openid:', openid);
      await helpPostsCollection.where({ openid }).remove();
    }
    
    // 5. 删除用户的紧急求助记录（同时基于 userId、openid 和 elderId）
    console.log('删除用户的紧急求助记录，userId:', userId);
    await emergenciesCollection.where({ userId }).remove();
    if (openid) {
      console.log('删除用户的紧急求助记录，openid:', openid);
      await emergenciesCollection.where({ openid }).remove();
    }
    // 同时根据 elderId 删除，因为紧急求助记录存储的是 elderId
    console.log('删除用户的紧急求助记录，elderId:', userId);
    await emergenciesCollection.where({ elderId: userId }).remove();
    
    // 6. 删除用户的活动报名记录
    if (openid) {
      console.log('删除用户的活动报名记录，openid:', openid);
      await activityParticipantsCollection.where({ openid }).remove();
    }
    
    // 7. 删除用户本身
    console.log('执行删除用户操作，ID:', userId);
    const deleteResult = await usersCollection.doc(userId).remove();
    console.log('删除操作结果:', deleteResult);
    
    // 记录操作日志
    await db.collection('adminLogs').add({
      data: {
        action: 'deleteUser',
        userId: userId,
        username: user.username || '未知用户',
        timestamp: new Date(),
        status: 'success'
      }
    });
    
    return {
      success: true,
      message: '用户删除成功，所有关联数据已清除',
      deleteResult: deleteResult
    };
    
  } catch (error) {
    console.error('删除用户失败:', error);
    
    // 记录错误日志
    try {
      await db.collection('adminLogs').add({
        data: {
          action: 'deleteUser',
          userId: event.userId || '未知',
          timestamp: new Date(),
          status: 'error',
          error: error.message
        }
      });
    } catch (logError) {
      console.error('记录删除用户错误日志失败:', logError);
    }
    
    return {
      success: false,
      message: '删除用户失败',
      error: error.message,
      stack: error.stack
    };
  }
};