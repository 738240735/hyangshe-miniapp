// cloudfunctions/updateMedicationReminder/index.js
const cloud = require('wx-server-sdk');

// 初始化 cloud
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

exports.main = async (event, context) => {
  try {
    const wxContext = cloud.getWXContext();
    const { medicationId, isReminder } = event;
    
    // 验证参数
    if (!medicationId) {
      return {
        success: false,
        message: '请提供用药记录ID'
      };
    }
    
    // 更新用药提醒状态
    await db.collection('medications')
      .where({
        _id: medicationId,
        openid: wxContext.OPENID
      })
      .update({
        data: {
          isReminder: isReminder,
          updatedAt: new Date()
        }
      });
    
    return {
      success: true,
      message: '用药提醒状态更新成功'
    };
  } catch (err) {
    console.error('更新用药提醒状态失败:', err);
    return {
      success: false,
      message: '更新用药提醒状态失败'
    };
  }
};