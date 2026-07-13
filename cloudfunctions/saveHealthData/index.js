// cloudfunctions/saveHealthData/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const healthRecordsCollection = db.collection('healthRecords');

exports.main = async (event, context) => {
  try {
    console.log('=== 保存健康数据开始 ===');
    console.log('事件参数:', event);
    console.log('上下文参数:', context);
    
    const wxContext = cloud.getWXContext();
    const openid = wxContext.OPENID;
    
    console.log('OpenID:', openid);
    
    const { bloodPressure, bloodSugar, elderId } = event;
    
    console.log('健康数据:', { bloodPressure, bloodSugar });
    console.log('ElderId:', elderId);
    
    // 创建健康记录
    const newRecord = {
      openid: openid,
      elderId: elderId,
      bloodPressure: bloodPressure || '',
      bloodSugar: bloodSugar || '',
      createdAt: new Date()
    };
    
    console.log('创建健康记录:', newRecord);
    
    const createResult = await healthRecordsCollection.add({ data: newRecord });
    
    console.log('健康数据保存成功', createResult._id);
    console.log('保存结果:', createResult);
    
    return {
      success: true,
      message: '健康数据保存成功',
      recordId: createResult._id
    };
  } catch (error) {
    console.error('保存健康数据失败', error);
    console.error('错误消息:', error.message);
    console.error('错误堆栈:', error.stack);
    return {
      success: false,
      message: '保存健康数据失败',
      error: error.message
    };
  }
};