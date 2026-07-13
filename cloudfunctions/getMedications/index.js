// cloudfunctions/getMedications/index.js
const cloud = require('wx-server-sdk');

// 初始化 cloud
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

exports.main = async (event, context) => {
  try {
    const wxContext = cloud.getWXContext();
    const openid = wxContext.OPENID;
    const elderId = event.elderId;
    
    // 检查用户是否登录（openid存在且不为空）
    if (!openid && !elderId) {
      return {
        success: false,
        message: '请先登录'
      };
    }
    
    // 构建查询条件
    let query = db.collection('medications');
    
    // 如果提供了elderId，查询指定老人的用药列表
    if (elderId) {
      // 先根据elderId获取老人的openid
      const elderResult = await db.collection('users').doc(elderId).get();
      if (elderResult.data) {
        query = query.where({ openid: elderResult.data.openid });
      } else {
        return {
          success: false,
          message: '老人信息不存在'
        };
      }
    } else {
      // 否则查询当前用户的用药列表
      query = query.where({ openid });
    }
    
    const medications = await query.get();
    
    return {
      success: true,
      medications: medications.data
    };
  } catch (err) {
    console.error('获取用药列表失败:', err);
    return {
      success: false,
      message: '获取用药列表失败'
    };
  }
};