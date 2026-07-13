// cloudfunctions/getHealthRecords/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const healthRecordsCollection = db.collection('healthRecords');

exports.main = async (event, context) => {
  try {
    console.log('=== 获取健康记录开始 ===');
    console.log('事件参数:', event);
    console.log('上下文参数:', context);
    
    const wxContext = cloud.getWXContext();
    const openid = wxContext.OPENID;
    const elderId = event.elderId;
    
    console.log('OpenID:', openid);
    console.log('ElderId:', elderId);
    
    if (!openid && !elderId) {
      console.log('缺少用户标识');
      return {
        success: false,
        message: '缺少用户标识'
      };
    }
    
    // 构建查询条件
    let finalRecords = [];
    
    // 如果提供了elderId，先尝试根据elderId查询
    if (elderId) {
      // 直接查询elderId对应的健康记录
      const elderIdResult = await healthRecordsCollection
        .where({ elderId: elderId })
        .orderBy('createdAt', 'desc')
        .limit(10)
        .get();
      
      if (elderIdResult.data.length > 0) {
        finalRecords = elderIdResult.data;
      } else {
        // 如果根据elderId查询不到，尝试根据老人的openid查询
        try {
          const elderUserResult = await db.collection('users').doc(elderId).get();
          if (elderUserResult.data && elderUserResult.data.openid) {
            const elderOpenid = elderUserResult.data.openid;
            
            // 根据老人的openid查询健康记录
            const openidResult = await healthRecordsCollection
              .where({ openid: elderOpenid })
              .orderBy('createdAt', 'desc')
              .limit(10)
              .get();
            
            if (openidResult.data.length > 0) {
              finalRecords = openidResult.data;
            }
          }
        } catch (error) {
          console.error('获取老人信息失败:', error);
        }
      }
    } else {
      // 否则查询当前用户的健康记录
      const openidResult = await healthRecordsCollection
        .where({ openid: openid })
        .orderBy('createdAt', 'desc')
        .limit(10)
        .get();
      
      finalRecords = openidResult.data;
    }
    
    return {
      success: true,
      records: finalRecords,
      allRecordsCount: finalRecords.length,
      queryElderId: elderId
    };
  } catch (error) {
    console.error('获取健康记录失败', error);
    console.error('错误消息:', error.message);
    console.error('错误堆栈:', error.stack);
    // 即使出错也返回成功，避免前端崩溃
    return {
      success: true,
      records: [],
      message: '获取健康记录时发生错误，返回空列表'
    };
  }
};