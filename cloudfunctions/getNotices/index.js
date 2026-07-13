// cloudfunctions/getNotices/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const contentsCollection = db.collection('contents');

exports.main = async (event, context) => {
  try {
    console.log('getNotices 云函数被调用');
    
    // 检查数据库连接
    console.log('数据库连接检查...');
    
    // 从 contents 集合中获取类型为 'announcement' 的内容，按时间倒序排列
    console.log('查询公告数据...');
    const noticesResult = await contentsCollection
      .where({ type: 'announcement' })
      .orderBy('createdAt', 'desc')
      .get();
    
    console.log('公告数据查询成功', noticesResult.data);
    
    return {
      success: true,
      notices: noticesResult.data
    };
  } catch (error) {
    console.error('获取公告失败', error);
    return {
      success: false,
      message: '获取公告失败',
      error: error.message
    };
  }
};