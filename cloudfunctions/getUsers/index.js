// 获取用户列表云函数
const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  try {
    console.log('获取用户列表');
    
    const { page = 1, size = 20, status = '' } = event;
    
    // 构建查询
    let query = db.collection('users');
    
    // 如果指定了状态过滤
    if (status) {
      query = query.where({ status });
    }
    
    // 查询用户列表（支持分页）
    const result = await query.orderBy('uid', 'asc').skip((page - 1) * size).limit(size).get();
    
    console.log('用户列表获取成功:', result.data.length);
    
    // 为每个用户计算统计数据
    const usersWithStats = await Promise.all(
      result.data.map(async (user) => {
        try {
          // 并行计算三个统计数据
          const [orderCount, helpCount, activityCount] = await Promise.all([
            // 计算订单数量
            db.collection('orders')
              .where({ openid: user.openid })
              .count(),
            
            // 计算求助数量
            db.collection('emergencies')
              .where({ openid: user.openid })
              .count(),
            
            // 计算活动参与数量
            db.collection('activities')
              .where({
                participants: db.command.in([user._id])
              })
              .count()
          ]);
          
          // 添加统计数据到用户信息
          return {
            ...user,
            orderCount: orderCount.total,
            helpCount: helpCount.total,
            activityCount: activityCount.total
          };
        } catch (error) {
          console.error('计算用户统计数据失败:', error);
          // 如果计算失败，返回原始用户信息
          return user;
        }
      })
    );
    
    return {
      success: true,
      message: '用户列表获取成功',
      users: usersWithStats
    };
    
  } catch (error) {
    console.error('获取用户列表失败:', error);
    return {
      success: false,
      message: '获取用户列表失败',
      error: error.message
    };
  }
};
