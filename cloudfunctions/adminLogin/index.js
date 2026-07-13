// 管理员登录云函数
const cloud = require('wx-server-sdk');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

// JWT 密钥（实际部署时应使用环境变量）
const JWT_SECRET = 'your-secret-key-here';

// 登录尝试限制配置
const LOGIN_ATTEMPTS_LIMIT = 5;
const LOGIN_LOCKOUT_DURATION = 30 * 60 * 1000; // 30分钟

exports.main = async (event, context) => {
  try {
    const { username, password } = event;
    
    // 参数验证
    if (!username || !password) {
      return {
        success: false,
        message: '用户名和密码不能为空'
      };
    }
    
    console.log('管理员登录尝试:', username);
    
    // 查找管理员账户
    const adminResult = await db.collection('admins').where({
      username: username
    }).get();
    
    if (adminResult.data.length === 0) {
      return {
        success: false,
        message: '用户名或密码错误'
      };
    }
    
    const admin = adminResult.data[0];
    
    // 检查账户状态
    if (admin.status !== 'active') {
      return {
        success: false,
        message: '账户已被禁用'
      };
    }
    
    // 检查登录尝试次数
    if (admin.loginAttempts && admin.loginAttempts >= LOGIN_ATTEMPTS_LIMIT) {
      const lastLoginAttempt = admin.lastLoginAttempt;
      const now = new Date();
      
      if (now - lastLoginAttempt < LOGIN_LOCKOUT_DURATION) {
        const remainingTime = Math.ceil((LOGIN_LOCKOUT_DURATION - (now - lastLoginAttempt)) / 1000 / 60);
        return {
          success: false,
          message: `登录尝试次数过多，请${remainingTime}分钟后再试`
        };
      } else {
        // 锁定时间已过，重置登录尝试次数
        await db.collection('admins').doc(admin._id).update({
          data: {
            loginAttempts: 0
          }
        });
      }
    }
    
    // 验证密码
    const passwordMatch = bcrypt.compareSync(password, admin.password);
    
    if (!passwordMatch) {
      // 记录登录失败
      const loginAttempts = (admin.loginAttempts || 0) + 1;
      await db.collection('admins').doc(admin._id).update({
        data: {
          loginAttempts: loginAttempts,
          lastLoginAttempt: new Date()
        }
      });
      
      return {
        success: false,
        message: '用户名或密码错误'
      };
    }
    
    // 登录成功，重置登录尝试次数
    const now = new Date();
    await db.collection('admins').doc(admin._id).update({
      data: {
        loginAttempts: 0,
        lastLoginAt: now
      }
    });

    

    // 根据角色类型设置权限
    let permissions = [];
    switch (admin.role_type) {
      case 0: // 超级管理员
        permissions = [
          'dashboard', 'orders', 'emergencies', 'help', 'users', 'content', 'sub-admins', 'health', 'products'
        ];
        break;
      case 1: // 商家总管
        permissions = [
          'dashboard', 'orders', 'products'
        ];
        break;
      case 2: // 运营客服
        permissions = [
          'dashboard', 'content'
        ];
        break;
      case 3: // 护理主管
        permissions = [
          'dashboard', 'users', 'health'
        ];
        break;
      case 4: // 工作人员
        permissions = [
          'dashboard', 'emergencies', 'help'
        ];
        break;
      default:
        permissions = [];
    }

    // 生成JWT Token
    const expiryTime = Math.floor(Date.now() / 1000) + (24 * 60 * 60); // 24小时过期
    const token = jwt.sign(
      {
        adminId: admin._id,
        username: admin.username,
        role: admin.role,
        role_type: admin.role_type,
        permissions: permissions,
        exp: expiryTime
      },
      JWT_SECRET
    );

    console.log('管理员登录成功:', username);

    // 记录登录日志
    await db.collection('adminLogs').add({
      data: {
        adminId: admin._id,
        username: admin.username,
        action: 'login',
        ip: event.clientIP || 'unknown',
        userAgent: event.userAgent || 'unknown',
        timestamp: now,
        status: 'success'
      }
    });

    // 根据角色类型确定跳转路径
    let redirectPath = '';
    if (admin.role_type === 0) {
      // 超级管理员
      redirectPath = '/pages/admin/dashboard/dashboard';
    } else if (admin.role_type === 1) {
      // 商家总管 - 跳转到主管理员后台
      redirectPath = '/pages/admin/dashboard/dashboard';
    } else if (admin.role_type === 2) {
      // 运营客服
      redirectPath = '/pages/admin/dashboard/dashboard';
    } else if (admin.role_type === 3) {
      // 护理主管
      redirectPath = '/pages/admin/dashboard/dashboard';
    } else if (admin.role_type === 4) {
      // 工作人员
      redirectPath = '/pages/admin/dashboard/dashboard';
    }

    // 返回登录成功信息
    return {
      success: true,
      message: '登录成功',
      data: {
        token: token,
        expiryTime: expiryTime,
        admin: {
          _id: admin._id,
          username: admin.username,
          role: admin.role,
          role_type: admin.role_type,
          name: admin.name,
          phone: admin.phone,
          permissions: permissions,
          createdAt: admin.createdAt,
          lastLogin: now
        },
        redirectPath: redirectPath
      }
    };
    
  } catch (error) {
    console.error('管理员登录失败:', error);
    
    // 记录错误日志
    try {
      await db.collection('adminLogs').add({
        data: {
          action: 'login',
          ip: event.clientIP || 'unknown',
          userAgent: event.userAgent || 'unknown',
          timestamp: new Date(),
          status: 'error',
          error: error.message
        }
      });
    } catch (logError) {
      console.error('记录登录错误日志失败:', logError);
    }
    
    return {
      success: false,
      message: '登录失败，请稍后重试',
      error: error.message
    };
  }
};
