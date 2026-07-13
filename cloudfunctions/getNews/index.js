// cloudfunctions/getNews/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const contentsCollection = db.collection('contents');

exports.main = async (event, context) => {
  try {
    console.log('getNews 云函数被调用');
    
    // 检查数据库连接
    console.log('数据库连接检查...');
    
    // 从 contents 集合中获取类型为 'news' 的内容，按时间倒序排列
    console.log('查询新闻数据...');
    const newsResult = await contentsCollection
      .where({ type: 'news' })
      .orderBy('createdAt', 'desc')
      .get();
    
    console.log('新闻数据查询成功', newsResult.data);
    
    return {
      success: true,
      news: newsResult.data
    };
  } catch (error) {
    console.error('获取新闻失败', error);
    return {
      success: false,
      message: '获取新闻失败',
      error: error.message
    };
  }
};
