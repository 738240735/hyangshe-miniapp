// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  try {
    const { adminId, page = 1, pageSize = 10, type = '' } = event
    
    // 构建查询条件
    let query = db.collection('adminLogs')
    
    // 如果指定了管理员ID，则只查询该管理员的日志
    if (adminId) {
      query = query.where({ adminId })
    }
    
    // 计算总记录数
    const countResult = await query.count()
    const total = countResult.total
    
    // 分页查询
    let logs = await query
      .orderBy('timestamp', 'desc')
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .get()
      .then(res => res.data)
    
    // 处理日志数据
    logs = logs.map(log => ({
      ...log,
      createdAt: log.timestamp,
      adminUsername: log.username || '未知管理员',
      detail: log.status || log.error || '无详情',
      type: log.action === 'login' ? 'login' : 'operation'
    }))
    
    // 过滤日志类型
    if (type) {
      logs = logs.filter(log => log.type === type)
    }
    
    return {
      success: true,
      logs,
      total
    }
  } catch (error) {
    console.error('获取操作日志失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}