// cloudfunctions/getDashboardData/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

exports.main = async (event, context) => {
  try {
    console.log('=== 获取仪表盘数据开始 ===');
    
    // 获取总注册用户数
    console.log('获取总注册用户数');
    const userCountResult = await db.collection('users').count();
    const totalUsers = userCountResult.total;
    console.log('总注册用户数:', totalUsers);
    
    // 获取今日服务订单数
    console.log('获取今日服务订单数');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    console.log('今日开始时间:', today);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    console.log('明日开始时间:', tomorrow);
    
    const todayOrdersResult = await db.collection('orders')
      .where({
        createdAt: _.gte(today).and(_.lt(tomorrow))
      })
      .count();
    const todayOrders = todayOrdersResult.total;
    console.log('今日服务订单数:', todayOrders);
    
    // 获取本月求助事件数
    console.log('获取本月求助事件数');
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    console.log('本月开始时间:', monthStart);
    
    const monthEnd = new Date(monthStart);
    monthEnd.setMonth(monthEnd.getMonth() + 1);
    console.log('下月开始时间:', monthEnd);
    
    // 先查询所有求助事件，查看实际的 createdAt 字段
    console.log('查询所有求助事件，查看实际的 createdAt 字段');
    const allEmergencies = await db.collection('emergencies').get();
    console.log('所有求助事件数量:', allEmergencies.data.length);
    console.log('所有求助事件:', allEmergencies.data);
    
    // 检查每个求助事件的 createdAt 字段
    allEmergencies.data.forEach((emergency, index) => {
      console.log(`求助事件 ${index}: createdAt = ${emergency.createdAt}, 类型 = ${typeof emergency.createdAt}`);
      console.log(`求助事件 ${index}: status = ${emergency.status}`);
    });
    
    // 尝试使用不同的查询条件
    console.log('尝试使用不同的查询条件获取本月求助事件数');
    const monthEmergenciesResult = await db.collection('emergencies')
      .where({
        createdAt: _.gte(monthStart)
      })
      .count();
    const monthEmergencies = monthEmergenciesResult.total;
    console.log('本月求助事件数:', monthEmergencies);
    
    // 获取待处理事项数
    console.log('获取待处理订单数');
    const pendingOrdersResult = await db.collection('orders')
      .where({ status: 'pending' })
      .count();
    console.log('待处理订单数:', pendingOrdersResult.total);
    
    console.log('获取待处理求助事件数');
    const pendingEmergenciesResult = await db.collection('emergencies')
      .where({ status: 'pending' })
      .count();
    console.log('待处理求助事件数:', pendingEmergenciesResult.total);
    
    const pendingItems = pendingOrdersResult.total + pendingEmergenciesResult.total;
    console.log('待处理事项总数:', pendingItems);
    
    // 获取最新求助事件
    console.log('获取最新求助事件');
    const latestEmergencies = await db.collection('emergencies')
      .orderBy('createdAt', 'desc')
      .limit(5)
      .get();
    console.log('最新求助事件数量:', latestEmergencies.data.length);
    console.log('最新求助事件:', latestEmergencies.data);
    
    // 获取最新订单
    console.log('获取最新订单');
    const latestOrders = await db.collection('orders')
      .orderBy('createdAt', 'desc')
      .limit(5)
      .get();
    console.log('最新订单数量:', latestOrders.data.length);
    console.log('最新订单:', latestOrders.data);
    
    console.log('=== 获取仪表盘数据结束 ===');
    
    return {
      success: true,
      data: {
        totalUsers: totalUsers,
        todayOrders: todayOrders,
        monthEmergencies: monthEmergencies,
        pendingItems: pendingItems,
        latestEmergencies: latestEmergencies.data,
        latestOrders: latestOrders.data
      }
    };
  } catch (error) {
    console.error('获取仪表盘数据失败', error);
    console.error('获取仪表盘数据失败 message:', error.message);
    console.error('获取仪表盘数据失败 stack:', error.stack);
    return {
      success: false,
      message: '获取仪表盘数据失败',
      error: error.message
    };
  }
};