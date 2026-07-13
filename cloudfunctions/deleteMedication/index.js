// cloudfunctions/deleteMedication/index.js
const cloud = require('wx-server-sdk');

// 初始化 cloud
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

exports.main = async (event, context) => {
  try {
    const wxContext = cloud.getWXContext();
    const { medicationId } = event;
    
    // 验证参数
    if (!medicationId) {
      return {
        success: false,
        message: '请提供用药记录ID'
      };
    }
    
    // 删除用药记录
    await db.collection('medications')
      .where({
        _id: medicationId,
        openid: wxContext.OPENID
      })
      .remove();
    
    return {
      success: true,
      message: '用药删除成功'
    };
  } catch (err) {
    console.error('删除用药失败:', err);
    return {
      success: false,
      message: '删除用药失败'
    };
  }
};