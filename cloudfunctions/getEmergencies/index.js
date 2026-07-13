// 获取求助列表云函数
const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  try {
    console.log('获取求助列表');
    
    // 查询求助列表，按时间倒序排列
    const result = await db.collection('emergencies')
      .orderBy('createdAt', 'desc')
      .get();
    
    console.log('求助列表获取成功:', result.data.length);
    
    // 为每个求助记录关联查询用户信息
    const emergenciesWithUserInfo = await Promise.all(
      result.data.map(async (emergency) => {
        try {
          // 根据openid查询用户信息
          let userInfo = null;
          if (emergency.openid) {
            const userResult = await db.collection('users')
              .where({ openid: emergency.openid })
              .get();
            if (userResult.data.length > 0) {
              userInfo = userResult.data[0];
            }
          } else if (emergency.elderId) {
            // 或者根据elderId查询用户信息
            const userResult = await db.collection('users')
              .doc(emergency.elderId)
              .get();
            userInfo = userResult.data;
          }
          
          return {
            ...emergency,
            userInfo: userInfo ? {
              nickName: userInfo.nickName || userInfo.nickname || '未设置昵称',
              realName: userInfo.realName || '未设置',
              phone: userInfo.phone || '未设置'
            } : {
              nickName: '未设置昵称',
              realName: '未设置',
              phone: '未设置'
            },
            userId: userInfo ? userInfo.uid || userInfo._id : '未知',
            emergencyContact: userInfo ? userInfo.emergencyContact : {}
          };
        } catch (error) {
          console.error('获取用户信息失败:', error);
          return {
            ...emergency,
            userInfo: {
              nickName: '未设置昵称',
              realName: '未设置',
              phone: '未设置'
            },
            userId: '未知',
            emergencyContact: {}
          };
        }
      })
    );
    
    return {
      success: true,
      message: '求助列表获取成功',
      emergencies: emergenciesWithUserInfo
    };
    
  } catch (error) {
    console.error('获取求助列表失败:', error);
    return {
      success: false,
      message: '获取求助列表失败',
      error: error.message
    };
  }
};
