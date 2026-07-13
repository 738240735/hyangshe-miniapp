// cloudfunctions/addMedication/index.js
const cloud = require('wx-server-sdk');

// 初始化 cloud
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

exports.main = async (event, context) => {
  try {
    const wxContext = cloud.getWXContext();
    const { name, time, isReminder } = event;
    
    // 验证参数
    if (!name || !time) {
      return {
        success: false,
        message: '请填写完整的用药信息'
      };
    }
    
    // 添加用药记录
    const result = await db.collection('medications').add({
      data: {
        openid: wxContext.OPENID,
        name: name,
        time: time,
        isReminder: isReminder || true,
        createdAt: new Date()
      }
    });
    
    return {
      success: true,
      message: '用药添加成功',
      medicationId: result._id
    };
  } catch (err) {
    console.error('添加用药失败:', err);
    return {
      success: false,
      message: '添加用药失败'
    };
  }
};