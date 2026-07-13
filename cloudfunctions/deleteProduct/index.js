// cloudfunctions/deleteProduct/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const productsCollection = db.collection('products');

exports.main = async (event, context) => {
  try {
    const { _id } = event;
    
    if (!_id) {
      return {
        success: false,
        message: '请提供商品ID'
      };
    }
    
    await productsCollection.doc(_id).remove();
    
    // 记录操作日志
    await db.collection('adminLogs').add({
      data: {
        adminId: event.adminId,
        username: event.username,
        action: 'deleteProduct',
        productId: _id,
        timestamp: new Date(),
        status: 'success'
      }
    });
    
    return {
      success: true
    };
  } catch (error) {
    console.error('删除商品失败:', error);
    
    // 记录错误日志
    try {
      await db.collection('adminLogs').add({
        data: {
          adminId: event.adminId,
          username: event.username,
          action: 'deleteProduct',
          productId: event._id || '未知',
          timestamp: new Date(),
          status: 'error',
          error: error.message
        }
      });
    } catch (logError) {
      console.error('记录删除商品错误日志失败:', logError);
    }
    
    return {
      success: false,
      message: '删除商品失败'
    };
  }
};