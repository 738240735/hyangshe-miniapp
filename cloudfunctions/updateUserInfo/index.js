/**
 * updateUserInfo 云函数
 * 功能：更新用户信息（真实姓名、昵称、手机号、地址）
 * 版本：1.0.0
 * 作者：系统自动生成
 */

// 导入依赖
const cloud = require('wx-server-sdk');
const securityCheck = require('./securityCheck');

// 初始化云开发环境
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

// 获取数据库实例
const db = cloud.database();
const usersCollection = db.collection('users');

/**
 * 验证更新字段
 * @param {Object} data - 要验证的数据
 * @param {string} [data.realName] - 真实姓名
 * @param {string} [data.nickname] - 昵称
 * @param {string} [data.phone] - 手机号
 * @param {string} [data.address] - 地址
 * @param {string} [data.gender] - 性别
 * @param {number} [data.age] - 年龄
 * @param {string} [data.medicalRecord] - 病历信息
 * @returns {Object} - 验证结果
 */
function validateUpdateData(data) {
  const errors = [];
  
  // 验证真实姓名
  if (data.realName !== undefined) {
    if (typeof data.realName !== 'string') {
      errors.push('真实姓名必须是字符串');
    } else if (data.realName.length === 0) {
      errors.push('真实姓名不能为空');
    } else if (data.realName.length > 20) {
      errors.push('真实姓名不能超过20个字符');
    }
  }
  
  // 验证昵称
  if (data.nickname !== undefined) {
    if (typeof data.nickname !== 'string') {
      errors.push('昵称必须是字符串');
    } else if (data.nickname.length === 0) {
      errors.push('昵称不能为空');
    } else if (data.nickname.length > 30) {
      errors.push('昵称不能超过30个字符');
    }
  }
  
  // 验证手机号
  if (data.phone !== undefined) {
    if (typeof data.phone !== 'string') {
      errors.push('手机号必须是字符串');
    } else if (!/^1[3-9]\d{9}$/.test(data.phone)) {
      errors.push('手机号格式不正确');
    }
  }
  
  // 验证地址
  if (data.address !== undefined) {
    if (typeof data.address !== 'string') {
      errors.push('地址必须是字符串');
    } else if (data.address.length > 100) {
      errors.push('地址不能超过100个字符');
    }
  }
  
  // 验证性别
  if (data.gender !== undefined) {
    if (typeof data.gender !== 'string') {
      errors.push('性别必须是字符串');
    } else if (!['male', 'female'].includes(data.gender)) {
      errors.push('性别只能是 male 或 female');
    }
  }
  
  // 验证年龄
  if (data.age !== undefined) {
    if (typeof data.age !== 'number' && typeof data.age !== 'string') {
      errors.push('年龄必须是数字或字符串');
    } else {
      const age = parseInt(data.age);
      if (isNaN(age)) {
        errors.push('年龄必须是有效的数字');
      } else if (age < 0 || age > 150) {
        errors.push('年龄必须在 0-150 之间');
      }
    }
  }
  
  // 验证病历信息
  if (data.medicalRecord !== undefined) {
    if (typeof data.medicalRecord !== 'string') {
      errors.push('病历信息必须是字符串');
    } else if (data.medicalRecord.length > 500) {
      errors.push('病历信息不能超过500个字符');
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * 主函数
 * @param {Object} event - 事件对象
 * @param {string} [event.realName] - 真实姓名
 * @param {string} [event.nickname] - 昵称
 * @param {string} [event.phone] - 手机号
 * @param {string} [event.address] - 地址
 * @param {string} [event.gender] - 性别
 * @param {number|string} [event.age] - 年龄
 * @param {string} [event.medicalRecord] - 病历信息
 * @param {string} [event.userId] - 用户ID（用于管理员操作）
 * @param {Object} context - 上下文对象
 * @returns {Promise<Object>} - 返回结果
 */
exports.main = async (event, context) => {
  try {
    // 获取微信上下文，获取用户唯一标识
    const wxContext = cloud.getWXContext();
    const openid = wxContext.OPENID;
    
    // 解构事件参数
    const { realName, nickname, phone, address, gender, age, medicalRecord, userId } = event;
    
    // 检查是否提供了至少一个字段
    if (!realName && !nickname && !phone && !address && !gender && !age && !medicalRecord) {
      return {
        success: false,
        message: '请输入要更新的信息'
      };
    }
    
    // 验证字段格式
    const validationResult = validateUpdateData({ realName, nickname, phone, address, gender, age, medicalRecord });
    if (!validationResult.isValid) {
      return {
        success: false,
        message: '参数验证失败',
        errors: validationResult.errors
      };
    }
    
    // 内容安全检测
    if (realName) {
      const isRealNameSafe = await securityCheck.checkText(realName);
      if (!isRealNameSafe) {
        return {
          success: false,
          message: '真实姓名包含敏感内容，请修改后重试'
        };
      }
    }
    
    if (nickname) {
      const isNicknameSafe = await securityCheck.checkText(nickname);
      if (!isNicknameSafe) {
        return {
          success: false,
          message: '昵称包含敏感内容，请修改后重试'
        };
      }
    }
    
    if (address) {
      const isAddressSafe = await securityCheck.checkText(address);
      if (!isAddressSafe) {
        return {
          success: false,
          message: '地址包含敏感内容，请修改后重试'
        };
      }
    }
    
    if (medicalRecord) {
      const isMedicalRecordSafe = await securityCheck.checkText(medicalRecord);
      if (!isMedicalRecordSafe) {
        return {
          success: false,
          message: '病历信息包含敏感内容，请修改后重试'
        };
      }
    }
    
    // 构建更新数据对象
    const updateData = {
      updatedAt: new Date() // 更新时间戳
    };
    
    // 只添加提供的字段
    if (realName !== undefined) {
      updateData.realName = realName;
    }
    
    if (nickname !== undefined) {
      updateData.nickname = nickname;
    }
    
    if (phone !== undefined) {
      updateData.phone = phone;
    }
    
    if (address !== undefined) {
      updateData.address = address;
    }
    
    if (gender !== undefined) {
      updateData.gender = gender;
    }
    
    if (age !== undefined) {
      // 将年龄转换为数字
      updateData.age = parseInt(age);
    }
    
    if (medicalRecord !== undefined) {
      updateData.medicalRecord = medicalRecord;
    }
    
    // 构建查询条件
    let queryCondition = {};
    if (userId) {
      // 管理员操作：通过userId更新
      queryCondition = { _id: userId };
    } else {
      // 普通用户操作：通过openid更新
      queryCondition = { openid };
    }
    
    // 权限验证：验证用户是否存在
    const userExists = await usersCollection
      .where(queryCondition)
      .count();
    
    if (userExists.total === 0) {
      return {
        success: false,
        message: '更新失败，用户不存在'
      };
    }
    
    // 使用事务处理并发更新，确保数据一致性
    try {
      const updateResult = await db.runTransaction(async transaction => {
        // 再次检查用户存在性，防止并发删除
        const userDoc = await transaction
          .collection('users')
          .where(queryCondition)
          .get();
        
        if (userDoc.data.length === 0) {
          throw new Error('用户不存在');
        }
        
        // 执行更新操作
        const result = await transaction
          .collection('users')
          .where(queryCondition)
          .update({
            data: updateData
          });
        
        return result;
      });
      
      // 检查更新结果
      if (updateResult.stats.updated === 0) {
        return {
          success: false,
          message: '更新失败，用户不存在'
        };
      }
    } catch (transactionError) {
      console.error('事务执行失败:', transactionError);
      return {
        success: false,
        message: '更新失败，数据处理错误',
        error: transactionError.message
      };
    }
    
    // 记录操作日志（仅管理员操作）
    if (userId) {
      await db.collection('adminLogs').add({
        data: {
          action: 'updateUserInfo',
          userId: userId,
          updatedFields: Object.keys(updateData).filter(key => key !== 'updatedAt'),
          timestamp: new Date(),
          status: 'success'
        }
      });
    }
    
    // 返回成功结果
    return {
      success: true,
      message: '更新成功',
      data: {
        updatedFields: Object.keys(updateData).filter(key => key !== 'updatedAt'), // 排除updatedAt字段
        updatedAt: updateData.updatedAt
      }
    };
  } catch (error) {
    console.error('更新用户信息失败', error);
    
    // 分类处理错误
    let errorMessage = '更新失败';
    let errorCode = 'UNKNOWN_ERROR';
    
    if (error.code === 'DATABASE_ERROR') {
      errorMessage = '数据库操作失败';
      errorCode = 'DATABASE_ERROR';
    } else if (error.code === 'PERMISSION_DENIED') {
      errorMessage = '权限不足';
      errorCode = 'PERMISSION_DENIED';
    } else if (error.code === 'INVALID_PARAMS') {
      errorMessage = '参数错误';
      errorCode = 'INVALID_PARAMS';
    } else if (error.code === 'NETWORK_ERROR') {
      errorMessage = '网络错误';
      errorCode = 'NETWORK_ERROR';
    } else if (error.message.includes('timeout')) {
      errorMessage = '请求超时';
      errorCode = 'TIMEOUT_ERROR';
    } else if (error.message.includes('connection')) {
      errorMessage = '连接错误';
      errorCode = 'CONNECTION_ERROR';
    }
    
    // 记录详细错误日志
    console.error('更新用户信息详细错误:', {
      openid,
      errorCode,
      errorMessage,
      originalError: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString()
    });
    
    // 记录操作日志（仅管理员操作）
    if (userId) {
      await db.collection('adminLogs').add({
        data: {
          action: 'updateUserInfo',
          userId: userId,
          updatedFields: Object.keys(updateData || {}).filter(key => key !== 'updatedAt'),
          timestamp: new Date(),
          status: 'error',
          error: error.message
        }
      });
    }
    
    // 返回错误结果
    return {
      success: false,
      message: errorMessage,
      errorCode,
      error: error.message
    };
  }
};