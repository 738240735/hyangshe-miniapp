// cloudfunctions/bindElder/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const usersCollection = db.collection('users');

exports.main = async (event, context) => {
  try {
    const wxContext = cloud.getWXContext();
    const openid = wxContext.OPENID;
    const { action, bindingCode, userId } = event;
    
    console.log('BindElder Action:', action);
    console.log('User OpenID:', openid);
    console.log('Event Data:', event);
    console.log('Provided User ID:', userId);
    
    // 获取当前用户信息
    let userResult;
    if (userId) {
      // 如果提供了userId，直接通过userId查询
      console.log('Getting user info by User ID:', userId);
      userResult = await usersCollection.doc(userId).get();
      console.log('User query result by ID:', userResult);
      
      if (!userResult.data) {
        console.log('User not found for User ID:', userId);
        return {
          success: false,
          message: '用户不存在',
          userId: userId
        };
      }
    } else {
      // 否则通过openid查询
      console.log('Getting user info for OpenID:', openid);
      userResult = await usersCollection.where({ openid }).get();
      console.log('User query result by OpenID:', userResult);
      
      if (userResult.data.length === 0) {
        console.log('User not found for OpenID:', openid);
        return {
          success: false,
          message: '用户不存在',
          openid: openid
        };
      }
    }
    
    const currentUser = userId ? userResult.data : userResult.data[0];
    console.log('Current User:', currentUser);
    console.log('Current User Role:', currentUser.role);
    console.log('Current User ID:', currentUser._id);
    console.log('Current User OpenID:', currentUser.openid);
    
    if (action === 'getBindingCode') {
      console.log('Processing getBindingCode action');
      // 老人获取自己的绑定邀请码
      if (currentUser.role !== 'elder') {
        console.log('User role is not elder, cannot get binding code. Current role:', currentUser.role);
        return {
          success: false,
          message: '只有老人用户可以获取绑定邀请码',
          currentRole: currentUser.role
        };
      }
      
      // 生成或更新绑定邀请码
      const newBindingCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      console.log('Generating new binding code:', newBindingCode);
      
      try {
        console.log('Updating user with new binding code:', currentUser._id);
        await usersCollection.doc(currentUser._id).update({
          data: {
            bindingCode: newBindingCode,
            updatedAt: new Date()
          }
        });
        console.log('Binding code updated successfully');
      } catch (updateError) {
        console.error('Failed to update binding code:', updateError);
        return {
          success: false,
          message: '更新绑定码失败',
          error: updateError.message
        };
      }
      
      return {
        success: true,
        bindingCode: newBindingCode,
        userId: currentUser._id,
        userRole: currentUser.role
      };
    } else if (action === 'bindByCode') {
      // 家属通过邀请码绑定老人
      if (currentUser.role !== 'family') {
        return {
          success: false,
          message: '只有家属用户可以绑定老人'
        };
      }
      
      if (!bindingCode) {
        return {
          success: false,
          message: '请输入绑定邀请码'
        };
      }
      
      // 查找对应的老人用户
      const elderResult = await usersCollection.where({
        role: 'elder',
        bindingCode: bindingCode
      }).get();
      
      if (elderResult.data.length === 0) {
        return {
          success: false,
          message: '邀请码无效，请检查输入'
        };
      }
      
      const elderUser = elderResult.data[0];
      
      // 更新家属用户的绑定信息
      await usersCollection.doc(currentUser._id).update({
        data: {
          linkedElder: elderUser._id,
          elderInfo: {
            _id: elderUser._id,
            realName: elderUser.realName,
            nickname: elderUser.nickname
          },
          updatedAt: new Date()
        }
      });
      
      // 更新老人用户的家属信息
      const familyInfo = {
        _id: currentUser._id,
        realName: currentUser.realName,
        nickname: currentUser.nickname
      };
      
      await usersCollection.doc(elderUser._id).update({
        data: {
          familyMembers: db.command.push(familyInfo),
          updatedAt: new Date()
        }
      });
      
      return {
        success: true,
        message: '绑定成功',
        elderInfo: {
          _id: elderUser._id,
          realName: elderUser.realName,
          nickname: elderUser.nickname
        }
      };
    } else if (action === 'getLinkedElder') {
      // 获取家属绑定的老人信息
      if (currentUser.role !== 'family') {
        return {
          success: false,
          message: '只有家属用户可以获取绑定的老人信息'
        };
      }
      
      if (!currentUser.linkedElder) {
        return {
          success: false,
          message: '尚未绑定老人'
        };
      }
      
      const elderResult = await usersCollection.doc(currentUser.linkedElder).get();
      if (!elderResult.data) {
        return {
          success: false,
          message: '绑定的老人信息不存在'
        };
      }
      
      return {
        success: true,
        elderInfo: elderResult.data
      };
    } else {
      console.log('Invalid action:', action);
      return {
        success: false,
        message: '无效的操作类型',
        action: action
      };
    }
  } catch (error) {
    console.error('绑定操作失败', error);
    return {
      success: false,
      message: '操作失败',
      error: error.message,
      stack: error.stack
    };
  }
};