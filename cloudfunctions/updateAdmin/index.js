// 更新管理员云函数
const cloud = require('wx-server-sdk');
const bcrypt = require('bcryptjs');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  try {
    const { adminId, username, password, name, phone, role_type, openid, status } = event;
    
    console.log('更新管理员:', adminId);
    
    // 参数验证
    if (!adminId || !name || !phone) {
      return {
        success: false,
        message: '管理员ID、姓名和电话不能为空'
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
    
    // 更新管理员信息
    const updateData = {
      name: name,
      phone: phone,
      updatedAt: new Date()
    };
    
    if (username) {
      updateData.username = username;
    }
    
    if (password) {
      // 加密密码
      const salt = bcrypt.genSaltSync(10);
      const encryptedPassword = bcrypt.hashSync(password, salt);
      updateData.password = encryptedPassword;
    }
    
    if (role_type !== undefined) {
      updateData.role_type = role_type;
    }
    
    if (openid) {
      updateData.openid = openid;
    }
    
    if (status !== undefined) {
      updateData.status = status;
    }
    
    await db.collection('admins').doc(adminId).update({
      data: updateData
    });
    
    console.log('管理员更新成功:', adminId);
    
    // 记录操作日志
    await db.collection('adminLogs').add({
      data: {
        action: 'updateAdmin',
        adminId: adminId,
        username: existingAdmin.data.username,
        role_type: role_type || existingAdmin.data.role_type,
        openid: openid || existingAdmin.data.openid,
        timestamp: new Date(),
        status: 'success'
      }
    });
    
    return {
      success: true,
      message: '管理员信息更新成功'
    };
    
  } catch (error) {
    console.error('更新管理员失败:', error);
    return {
      success: false,
      message: '更新管理员失败',
      error: error.message
    };
  }
};
