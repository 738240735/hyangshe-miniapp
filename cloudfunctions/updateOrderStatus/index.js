// cloudfunctions/updateOrderStatus/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const ordersCollection = db.collection('orders');

exports.main = async (event, context) => {
  try {
    const { orderId, status } = event;
    
    if (!orderId || !status) {
      return {
        success: false,
        message: '缺少订单ID或状态'
      };
    }
    
    // 更新订单状态
    const updateResult = await ordersCollection
      .doc(orderId)
      .update({
        data: {
          status: status,
          updatedAt: new Date()
        }
      });
    
    if (updateResult.stats.updated === 0) {
      return {
        success: false,
        message: '订单不存在或更新失败'
      };
    }
    
    // 记录操作日志
    await db.collection('adminLogs').add({
      data: {
        adminId: event.adminId,
        username: event.username,
        action: 'updateOrderStatus',
        orderId: orderId,
        status: status,
        timestamp: new Date(),
        status: 'success'
      }
    });
    
    return {
      success: true,
      message: '订单状态更新成功'
    };
  } catch (error) {
    console.error('更新订单状态失败', error);
    
    // 记录错误日志
    try {
      await db.collection('adminLogs').add({
        data: {
          adminId: event.adminId,
          username: event.username,
          action: 'updateOrderStatus',
          orderId: orderId || '未知',
          timestamp: new Date(),
          status: 'error',
          error: error.message
        }
      });
    } catch (logError) {
      console.error('记录更新订单状态错误日志失败:', logError);
    }
    
    return {
      success: false,
      message: '更新订单状态失败',
      error: error.message
    };
  }
};