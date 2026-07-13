// 更新紧急求助状态云函数
const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  try {
    const { emergencyId, status } = event;
    
    console.log('更新紧急求助状态:', emergencyId, status);
    
    // 验证参数
    if (!emergencyId || !status) {
      return {
        success: false,
        message: '参数错误，缺少紧急求助ID或状态'
      };
    }
    
    // 验证状态值
    const validStatuses = ['pending', 'responded', 'resolved', 'processing', 'completed'];
    if (!validStatuses.includes(status)) {
      return {
        success: false,
        message: '无效的状态值'
      };
    }
    
    // 更新紧急求助状态
    await db.collection('emergencies').doc(emergencyId).update({
      data: {
        status,
        updatedAt: new Date()
      }
    });
    
    // 记录操作日志
    await db.collection('adminLogs').add({
      data: {
        action: 'updateEmergencyStatus',
        emergencyId: emergencyId,
        emergencyStatus: status,
        timestamp: new Date(),
        status: 'success'
      }
    });
    
    return {
      success: true,
      message: '紧急求助状态更新成功'
    };
    
  } catch (error) {
    console.error('更新紧急求助状态失败:', error);
    // 记录错误日志
    await db.collection('adminLogs').add({
      data: {
        action: 'updateEmergencyStatus',
        emergencyId: emergencyId,
        emergencyStatus: status,
        timestamp: new Date(),
        status: 'error',
        error: error.message
      }
    });
    return {
      success: false,
      message: '更新紧急求助状态失败',
      error: error.message
    };
  }
};
