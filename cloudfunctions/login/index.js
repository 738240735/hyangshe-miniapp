// cloudfunctions/login/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const usersCollection = db.collection('users');

exports.main = async (event, context) => {
  try {
    // 获取用户信息
    const wxContext = cloud.getWXContext();
    const openid = wxContext.OPENID;
    const { userInfo } = event;
    
    // 查找用户是否已存在
    const userResult = await usersCollection.where({ openid }).get();
    
    if (userResult.data.length > 0) {
      // 用户已存在，检查并更新角色
      let existingUser = userResult.data[0];
      const requestedRole = event.role || existingUser.role || 'elder';
      
      // 构建更新数据
    const updateData = {
      updatedAt: new Date(),
      status: 'active' // 更新为活跃状态
    };
      
      // 如果提供了用户信息，只更新头像，不更新昵称（保持符合要求格式的昵称）
      if (userInfo) {
        updateData.avatarUrl = userInfo.avatarUrl;
      }
      
      // 检查并添加UID字段
      if (!existingUser.uid) {
        // 计算新用户的UID
        const uidResult = await usersCollection.orderBy('uid', 'desc').limit(1).get();
        let newUid = 1;
        if (uidResult.data.length > 0 && uidResult.data[0].uid) {
          newUid = uidResult.data[0].uid + 1;
        }
        updateData.uid = newUid;
      }
      
      // 只有当用户没有角色字段时，才根据请求设置角色
      if (!existingUser.role) {
        updateData.role = requestedRole;
        
        // 添加角色特有字段
        if (requestedRole === 'family') {
          updateData.linkedElder = existingUser.linkedElder || null;
          // 删除家属用户的bindingCode字段，因为这个字段对于家属用户来说是不必要的
          if (existingUser.bindingCode) {
            updateData.bindingCode = null;
          }
        } else if (requestedRole === 'elder') {
          // 老人用户需要绑定邀请码字段
          updateData.bindingCode = existingUser.bindingCode || Math.random().toString(36).substring(2, 8).toUpperCase();
        }
      } else {
        // 如果角色相同，检查是否缺少必要字段
        // 确保老人用户有绑定邀请码字段
        if (existingUser.role === 'elder' && !existingUser.bindingCode) {
          updateData.bindingCode = Math.random().toString(36).substring(2, 8).toUpperCase();
        }
        
        // 确保家属用户有必要字段
        if (existingUser.role === 'family') {
          if (existingUser.linkedElder === undefined) {
            updateData.linkedElder = null;
          }
          // 删除家属用户的bindingCode字段，因为这个字段对于家属用户来说是不必要的
          if (existingUser.bindingCode) {
            updateData.bindingCode = null;
          }
        }
      }
      
      // 如果有需要更新的字段
      const hasUpdates = Object.keys(updateData).length > 1; // 除了updatedAt还有其他字段
      if (hasUpdates) {
        await usersCollection.doc(existingUser._id).update({ data: updateData });
        existingUser = {
          ...existingUser,
          ...updateData
        };
      }
      
      return {
        success: true,
        openid: openid,
        userInfo: existingUser
      };
    } else {
      // 用户不存在，创建新用户
      const role = event.role || 'elder'; // 支持指定角色，默认为老人
      
      // 生成默认昵称（无论是否提供了用户信息，都按照要求格式生成）
      let nickname;
      let avatarUrl = '';
      
      // 生成符合要求的默认昵称
      const rolePrefix = role === 'elder' ? '老人' : '家属';
      const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
      nickname = rolePrefix + randomSuffix;
      
      // 如果提供了用户信息，使用微信头像
      if (userInfo) {
        avatarUrl = userInfo.avatarUrl;
      }
      
      // 计算新用户的UID
      const uidResult = await usersCollection.orderBy('uid', 'desc').limit(1).get();
      let newUid = 1;
      if (uidResult.data.length > 0 && uidResult.data[0].uid) {
        newUid = uidResult.data[0].uid + 1;
      }
      
      const newUser = {
        openid: openid,
        uid: newUid,
        nickname: nickname,
        avatarUrl: avatarUrl,
        realName: '',
        role: role, // 角色：elder（老人）或 family（家属）
        emergencyContact: {
          name: '',
          phone: ''
        },
        address: '',
        createdAt: new Date(),
        updatedAt: new Date(),
        // 角色特有字段
        ...(role === 'family' ? {
          linkedElder: null // 绑定的老人ID
        } : {
          bindingCode: Math.random().toString(36).substring(2, 8).toUpperCase() // 绑定邀请码
        })
      };
      
      const createResult = await usersCollection.add({ data: newUser });
      
      return {
        success: true,
        openid: openid,
        userInfo: {
          ...newUser,
          _id: createResult._id
        }
      };
    }
  } catch (error) {
    console.error('登录失败', error);
    return {
      success: false,
      message: '登录失败',
      error: error.message
    };
  }
};