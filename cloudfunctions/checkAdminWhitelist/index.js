// 白名单检测云函数
const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  try {
    const { openid } = event;
    
    console.log('白名单检测:', openid);
    
    // 参数验证
    if (!openid) {
      return {
        success: false,
        message: 'openid不能为空'
      };
    }
    
    // 查询是否为管理员（主管理员或子管理员）
    const adminResult = await db.collection('admins').where({
      openid: openid
    }).get();
    
    const isAdmin = adminResult.data.length > 0;
    let adminType = null;
    
    if (isAdmin) {
      adminType = adminResult.data[0].role_type === 0 ? 'main' : 'sub';
    }
    
    console.log('白名单检测结果:', { isAdmin, adminType });
    
    return {
      success: true,
      message: '白名单检测成功',
      isAdmin: isAdmin,
      adminType: adminType
    };
    
  } catch (error) {
    console.error('白名单检测失败:', error);
    return {
      success: false,
      message: '白名单检测失败',
      error: error.message
    };
  }
};