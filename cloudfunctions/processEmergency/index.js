// cloudfunctions/processEmergency/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const emergenciesCollection = db.collection('emergencies');

exports.main = async (event, context) => {
  try {
    console.log('=== 处理紧急求助开始 ===');
    console.log('事件参数:', event);
    
    const { emergencyId, status } = event;
    
    if (!emergencyId || !status) {
      return {
        success: false,
        message: '缺少必要参数'
      };
    }
    
    // 更新紧急求助状态
    console.log('更新紧急求助状态:', emergencyId, status);
    const updateResult = await emergenciesCollection.doc(emergencyId).update({
      data: {
        status: status,
        processedAt: new Date()
      }
    });
    
    console.log('更新结果:', updateResult);
    
    // 获取更新后的紧急求助信息
    const emergencyResult = await emergenciesCollection.doc(emergencyId).get();
    const emergency = emergencyResult.data;
    
    console.log('更新后的紧急求助信息:', emergency);
    
    // 记录操作日志
    await db.collection('adminLogs').add({
      data: {
        action: 'processEmergency',
        emergencyId: emergencyId,
        emergencyStatus: status,
        timestamp: new Date(),
        status: 'success'
      }
    });
    
    return {
      success: true,
      message: '处理成功',
      emergency: emergency
    };
  } catch (error) {
    console.error('处理紧急求助失败', error);
    // 记录错误日志
    await db.collection('adminLogs').add({
      data: {
        action: 'processEmergency',
        emergencyId: emergencyId,
        emergencyStatus: status,
        timestamp: new Date(),
        status: 'error',
        error: error.message
      }
    });
    return {
      success: false,
      message: '处理失败',
      error: error.message
    };
  }
};