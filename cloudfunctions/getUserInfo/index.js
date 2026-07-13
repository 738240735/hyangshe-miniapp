// cloudfunctions/getUserInfo/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const usersCollection = db.collection('users');

exports.main = async (event, context) => {
  try {
    const wxContext = cloud.getWXContext();
    const openid = wxContext.OPENID;
    const { userId } = event;
    
    let userResult;
    let userInfo;
    
    // 如果提供了userId，则根据userId查询（管理员查询）
    if (userId) {
      userResult = await usersCollection.doc(userId).get();
      if (!userResult.data) {
        return {
          success: false,
          message: '用户不存在'
        };
      }
      userInfo = userResult.data;
    } else {
      // 否则根据openid查询（普通用户查询自己）
      userResult = await usersCollection.where({ openid }).get();
      
      if (userResult.data.length === 0) {
        return {
          success: false,
          message: '用户不存在'
        };
      }
      
      userInfo = userResult.data[0];
    }
    
    // 计算统计数据
    const [orderCount, helpCount, activityCount] = await Promise.all([
      // 计算订单数量
      db.collection('orders')
        .where({ openid: userInfo.openid })
        .count(),
      
      // 计算求助数量
      db.collection('emergencies')
        .where({ openid: userInfo.openid })
        .count(),
      
      // 计算活动参与数量
      db.collection('activities')
        .where({
          participants: db.command.in([userInfo._id])
        })
        .count()
    ]);
    
    // 添加统计数据到用户信息
    userInfo.orderCount = orderCount.total;
    userInfo.helpCount = helpCount.total;
    userInfo.activityCount = activityCount.total;
    
    return {
      success: true,
      userInfo: userInfo
    };
  } catch (error) {
    console.error('获取用户信息失败', error);
    return {
      success: false,
      message: '获取用户信息失败',
      error: error.message
    };
  }
};