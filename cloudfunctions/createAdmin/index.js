// 创建管理员云函数
const cloud = require('wx-server-sdk');
const bcrypt = require('bcryptjs');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  try {
    const { username, password, name, phone, role = 'normal', status = 'active', role_type = 0, openid = '' } = event;
    
    console.log('创建管理员:', username);
    
    // 参数验证
    if (!username || !password || !name || !phone) {
      return {
        success: false,
        message: '用户名、密码、姓名和电话不能为空'
      };
    }
    
    // 检查用户名是否已存在
    const existingAdmin = await db.collection('admins').where({
      username: username
    }).get();
    
    if (existingAdmin.data.length > 0) {
      return {
        success: false,
        message: '用户名已存在'
      };
    }
    
    // 加密密码
    const salt = bcrypt.genSaltSync(10);
    const encryptedPassword = bcrypt.hashSync(password, salt);
    
    // 创建管理员
    const result = await db.collection('admins').add({
      data: {
        username: username,
        password: encryptedPassword,
        name: name,
        phone: phone,
        role: role,
        role_type: role_type,
        openid: openid,
        status: status,
        createdAt: new Date(),
        lastLoginAt: null,
        loginAttempts: 0
      }
    });
    
    console.log('管理员创建成功:', result.id);
    
    // 记录操作日志
    await db.collection('adminLogs').add({
      data: {
        action: 'createAdmin',
        adminId: result.id,
        username: username,
        role_type: role_type,
        openid: openid,
        timestamp: new Date(),
        status: 'success'
      }
    });
    
    return {
      success: true,
      message: '管理员创建成功',
      adminId: result.id
    };
    
  } catch (error) {
    console.error('创建管理员失败:', error);
    return {
      success: false,
      message: '创建管理员失败',
      error: error.message
    };
  }
};
