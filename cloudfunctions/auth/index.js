// cloudfunctions/auth/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const usersCollection = db.collection('users');

// 简单的密码加密函数（实际项目中应使用更安全的加密方式）
function encryptPassword(password) {
  // 这里使用简单的字符串反转作为示例，实际项目中应使用 bcrypt 等加密库
  return password.split('').reverse().join('');
}

// 生成默认昵称，根据身份：老人/家属+四个随机数字字母组合
function generateNickname(role, phone) {
  if (phone) {
    // 获取手机号尾号
    const phoneLast4 = phone.substring(phone.length - 4);
    // 根据身份生成默认昵称
    const rolePrefix = role === 'elder' ? '老人' : '家属';
    return `${rolePrefix}${phoneLast4}`;
  } else {
    // 如果没有手机号，使用随机后缀
    const rolePrefix = role === 'elder' ? '老人' : '家属';
    const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `${rolePrefix}${randomSuffix}`;
  }
}

exports.main = async (event, context) => {
  try {
    const wxContext = cloud.getWXContext();
    const openid = wxContext.OPENID;
    const { action, role, phone, password } = event;
    
    if (!action || !role || !phone || !password) {
      return {
        success: false,
        message: '缺少必要参数'
      };
    }
    
    if (action === 'register') {
      // 注册功能
      // 检查手机号和角色的组合是否已存在
      const existingUser = await usersCollection.where({ phone, role }).get();
      if (existingUser.data.length > 0) {
        return {
          success: false,
          message: '该手机号已注册为' + (role === 'elder' ? '老人' : '家属') + '账号'
        };
      }
      
      // 加密密码
      const encryptedPassword = encryptPassword(password);
      
      // 创建新用户
      const newUser = {
        openid: openid,
        phone: phone,
        password: encryptedPassword,
        role: role,
        nickname: generateNickname(role, phone),
        realName: '',
        emergencyContact: {
          name: '',
          phone: ''
        },
        address: '',
        createdAt: new Date(),
        updatedAt: new Date(),
        // 角色特有字段
        ...(role === 'family' ? {
          linkedElder: null
        } : {
          bindingCode: Math.random().toString(36).substring(2, 8).toUpperCase()
        })
      };
      
      const createResult = await usersCollection.add({ data: newUser });
      
      // 返回用户信息（不包含密码）
      const { password: _, ...userInfoWithoutPassword } = newUser;
      
      return {
        success: true,
        openid: openid,
        userInfo: {
          ...userInfoWithoutPassword,
          _id: createResult._id
        }
      };
      
    } else if (action === 'login') {
      // 登录功能
      // 查找用户
      let userResult;
      let user;
      
      // 优先通过手机号和角色查找用户（密码登录方式）
      userResult = await usersCollection.where({ phone, role }).get();
      
      if (userResult.data.length > 0) {
        // 找到匹配的用户
        user = userResult.data[0];
        
        // 更新用户的openid，确保后续登录能够正确关联
        if (user.openid !== openid) {
          await usersCollection.doc(user._id).update({
            data: {
              openid: openid,
              updatedAt: new Date()
            }
          });
          
          // 更新本地用户信息
          user = {
            ...user,
            openid: openid
          };
        }
      } else {
        // 如果没有找到，尝试通过openid查找用户（微信一键登录方式）
        userResult = await usersCollection.where({ openid }).get();
        if (userResult.data.length === 0) {
          return {
            success: false,
            message: '用户不存在'
          };
        }
        
        user = userResult.data[0];
        
        // 验证角色
        if (user.role !== role) {
          return {
            success: false,
            message: '角色不匹配'
          };
        }
      }
      
      // 验证角色
      if (user.role !== role) {
        return {
          success: false,
          message: '角色不匹配'
        };
      }
      
      // 验证密码
      const encryptedPassword = encryptPassword(password);
      if (user.password !== encryptedPassword) {
        return {
          success: false,
          message: '密码错误'
        };
      }
      
      // 检查并添加必要字段
      const updateData = {
        updatedAt: new Date()
      };
      
      // 确保老人用户有绑定邀请码字段
      if (user.role === 'elder' && !user.bindingCode) {
        updateData.bindingCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      }
      
      // 确保家属用户有必要字段
      if (user.role === 'family') {
        if (user.linkedElder === undefined) {
          updateData.linkedElder = null;
        }
        if (!user.bindingCode) {
          updateData.bindingCode = Math.random().toString(36).substring(2, 8).toUpperCase();
        }
      }
      
      // 如果有需要更新的字段
      const hasUpdates = Object.keys(updateData).length > 1; // 除了updatedAt还有其他字段
      if (hasUpdates) {
        await usersCollection.doc(user._id).update({ data: updateData });
        // 更新本地用户信息
        user = {
          ...user,
          ...updateData
        };
      }
      
      // 返回用户信息（不包含密码）
      const { password: _, ...userInfoWithoutPassword } = user;
      
      return {
        success: true,
        openid: openid,
        userInfo: userInfoWithoutPassword
      };
      
    } else {
      return {
        success: false,
        message: '无效的操作类型'
      };
    }
    
  } catch (error) {
    console.error('认证操作失败', error);
    return {
      success: false,
      message: '操作失败',
      error: error.message
    };
  }
};