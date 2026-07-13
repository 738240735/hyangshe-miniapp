// 删除管理员云函数
const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  try {
    const { adminId } = event;
    
    console.log('删除管理员:', adminId);
    
    // 参数验证
    if (!adminId) {
      return {
        success: false,
        message: '管理员ID不能为空'
      };
    }
    
    // 检查管理员是否存在
    const existingAdmin = await db.collection('admins').doc(adminId).get();
    
    if (!existingAdmin.data) {
      return {
        success: false,
        message: '管理员不存在'
      };
    }
    
    // 禁止删除超级管理员
    if (existingAdmin.data.role === 'super') {
      return {
        success: false,
        message: '超级管理员不能被删除'
      };
    }
    
    // 删除管理员
    await db.collection('admins').doc(adminId).remove();
    
    console.log('管理员删除成功:', adminId);
    
    // 记录操作日志
    await db.collection('adminLogs').add({
      data: {
        action: 'deleteAdmin',
        adminId: adminId,
        username: existingAdmin.data.username,
        timestamp: new Date(),
        status: 'success'
      }
    });
    
    return {
      success: true,
      message: '管理员删除成功'
    };
    
  } catch (error) {
    console.error('删除管理员失败:', error);
    return {
      success: false,
      message: '删除管理员失败',
      error: error.message
    };
  }
};
