// 重置管理员密码云函数
const cloud = require('wx-server-sdk');
const bcrypt = require('bcryptjs');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  try {
    const { adminId, password, username, oldPassword, newPassword = 'admin123' } = event;
    
    console.log('重置管理员密码:', { adminId, username, password, oldPassword, newPassword });
    
    // 参数验证
    if (!adminId && !username) {
      return {
        success: false,
        message: '管理员ID或用户名不能为空'
      };
    }
    
    // 查找管理员
    let adminResult;
    if (adminId) {
      // 根据adminId查找
      adminResult = await db.collection('admins').where({
        _id: adminId
      }).get();
    } else {
      // 根据username查找
      adminResult = await db.collection('admins').where({
        username: username
      }).get();
    }
    
    if (adminResult.data.length === 0) {
      return {
        success: false,
        message: '管理员不存在'
      };
    }
    
    const admin = adminResult.data[0];
    
    // 验证旧密码
    if (oldPassword) {
      const isPasswordCorrect = bcrypt.compareSync(oldPassword, admin.password);
      if (!isPasswordCorrect) {
        return {
          success: false,
          message: '旧密码不正确'
        };
      }
    }
    
    // 验证密码复杂度
    const passwordToSet = password || newPassword;
    const passwordRegex = /^(?=.*[a-zA-Z])(?=.*\d)[a-zA-Z\d]{6,}$/;
    if (!passwordRegex.test(passwordToSet)) {
      return {
        success: false,
        message: '密码必须包含字母和数字，且长度至少6位'
      };
    }
    
    // 加密新密码
    const salt = bcrypt.genSaltSync(10);
    const encryptedPassword = bcrypt.hashSync(passwordToSet, salt);
    
    // 更新密码
    await db.collection('admins').doc(admin._id).update({
      data: {
        password: encryptedPassword
      }
    });
    
    console.log('管理员密码重置成功:', admin._id);
    
    // 记录操作日志
    await db.collection('adminLogs').add({
      data: {
        action: 'resetPassword',
        adminId: admin._id,
        username: admin.username,
        timestamp: new Date(),
        status: 'success'
      }
    });
    
    return {
      success: true,
      message: '管理员密码重置成功',
      adminId: admin._id
    };
    
  } catch (error) {
    console.error('重置管理员密码失败:', error);
    return {
      success: false,
      message: '重置管理员密码失败',
      error: error.message
    };
  }
};