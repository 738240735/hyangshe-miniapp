// 获取管理员列表云函数
const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  try {
    console.log('获取管理员列表');
    
    // 查询管理员列表
    const result = await db.collection('admins').get();
    
    console.log('管理员列表获取成功:', result.data.length);
    
    return {
      success: true,
      message: '管理员列表获取成功',
      admins: result.data
    };
    
  } catch (error) {
    console.error('获取管理员列表失败:', error);
    return {
      success: false,
      message: '获取管理员列表失败',
      error: error.message
    };
  }
};
