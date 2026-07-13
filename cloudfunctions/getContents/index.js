// 云函数：获取内容列表
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const contentsCollection = db.collection('contents');

exports.main = async (event, context) => {
  try {
    const { page = 1, size = 20, type = '' } = event;
    
    // 构建查询条件
    let query = contentsCollection;
    if (type) {
      query = query.where({ type });
    }
    
    // 计算跳过的记录数
    const skip = (page - 1) * size;
    
    // 查询内容列表
    const { data: contents, errMsg } = await query
      .orderBy('createdAt', 'desc')
      .skip(skip)
      .limit(size)
      .get();
    
    if (errMsg.includes('fail')) {
      throw new Error(errMsg);
    }
    
    // 查询总数
    const { total } = await query.count();
    
    return {
      success: true,
      data: {
        contents,
        total,
        page,
        size
      },
      message: '获取内容列表成功'
    };
  } catch (error) {
    console.error('获取内容列表失败:', error);
    return {
      success: false,
      data: null,
      message: '获取内容列表失败: ' + error.message
    };
  }
};
