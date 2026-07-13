// 云函数：删除内容
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const contentsCollection = db.collection('contents');

exports.main = async (event, context) => {
  try {
    const { contentId } = event;
    
    if (!contentId) {
      throw new Error('内容ID不能为空');
    }
    
    // 删除内容
    const { errMsg } = await contentsCollection
      .doc(contentId)
      .remove();
    
    if (errMsg.includes('fail')) {
      throw new Error(errMsg);
    }
    
    // 记录操作日志
    await db.collection('adminLogs').add({
      data: {
        action: 'deleteContent',
        contentId: contentId,
        timestamp: new Date(),
        status: 'success'
      }
    });
    
    return {
      success: true,
      message: '删除内容成功'
    };
  } catch (error) {
    console.error('删除内容失败:', error);
    
    // 记录错误日志
    try {
      await db.collection('adminLogs').add({
        data: {
          action: 'deleteContent',
          contentId: event.contentId || '未知',
          timestamp: new Date(),
          status: 'error',
          error: error.message
        }
      });
    } catch (logError) {
      console.error('记录删除内容错误日志失败:', logError);
    }
    
    return {
      success: false,
      message: '删除内容失败: ' + error.message
    };
  }
};
