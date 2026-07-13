// cloudfunctions/getContentById/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

exports.main = async (event, context) => {
  try {
    console.log('=== 获取内容详情开始 ===');
    console.log('获取内容详情，event:', event);
    console.log('获取内容详情，context:', context);
    
    // 直接从 event 中获取 contentId，不使用解构赋值
    const contentId = event.contentId;
    
    console.log('获取内容详情，contentId:', contentId);
    console.log('获取内容详情，contentId 类型:', typeof contentId);
    console.log('获取内容详情，contentId 是否存在:', contentId !== undefined && contentId !== null && contentId !== '');
    console.log('获取内容详情，contentId 长度:', contentId ? contentId.length : 0);
    
    if (!contentId) {
      console.error('获取内容详情失败：contentId 为空');
      return {
        success: false,
        message: '请提供内容ID',
        event: event
      };
    }
    
    try {
      // 尝试获取集合引用
      console.log('尝试获取 contents 集合引用');
      const contentsCollection = db.collection('contents');
      console.log('获取集合引用成功');
      
      // 尝试使用 doc 查询
      console.log('执行 doc 查询，contentId:', contentId);
      console.log('执行 doc 查询，contentId 类型:', typeof contentId);
      
      const docResult = await contentsCollection.doc(contentId).get();
      console.log('doc 查询结果:', docResult);
      console.log('doc 查询结果 data:', docResult.data);
      console.log('doc 查询结果 data 是否存在:', docResult.data !== undefined);
      console.log('doc 查询结果 data 是否为 null:', docResult.data === null);
      
      if (docResult.data !== undefined && docResult.data !== null) {
        console.log('获取内容详情成功（doc 查询）:', docResult.data);
        return {
          success: true,
          data: docResult.data,
          message: '获取内容详情成功'
        };
      } else {
        console.error('doc 查询失败：内容不存在，contentId:', contentId);
        console.error('doc 查询结果 data:', docResult.data);
      }
    } catch (docError) {
      console.error('doc 查询失败:', docError);
      console.error('doc 查询失败 message:', docError.message);
      console.error('doc 查询失败 stack:', docError.stack);
      
      // 如果是集合不存在的错误，先创建集合
      if (docError.message.includes('collection not exists')) {
        console.log('contents 集合不存在，尝试创建');
        try {
          await db.createCollection('contents');
          console.log('contents 集合创建成功');
          
          // 创建集合后再次尝试查询
          const contentsCollection = db.collection('contents');
          const docResult = await contentsCollection.doc(contentId).get();
          
          if (docResult.data !== undefined && docResult.data !== null) {
            console.log('获取内容详情成功（创建集合后）:', docResult.data);
            return {
              success: true,
              data: docResult.data,
              message: '获取内容详情成功'
            };
          } else {
            console.error('创建集合后查询失败：内容不存在，contentId:', contentId);
          }
        } catch (createError) {
          console.error('创建集合失败:', createError);
        }
      }
      
      // 如果 doc 查询失败，尝试使用 where 查询
      try {
        console.log('执行 where 查询，contentId:', contentId);
        console.log('执行 where 查询，contentId 类型:', typeof contentId);
        
        const contentsCollection = db.collection('contents');
        const whereResult = await contentsCollection.where({ _id: contentId }).get();
        console.log('where 查询结果:', whereResult);
        console.log('where 查询结果 data 长度:', whereResult.data.length);
        console.log('where 查询结果 data:', whereResult.data);
        
        if (whereResult.data.length > 0) {
          console.log('获取内容详情成功（where 查询）:', whereResult.data[0]);
          return {
            success: true,
            data: whereResult.data[0],
            message: '获取内容详情成功'
          };
        } else {
          console.error('where 查询失败：内容不存在，contentId:', contentId);
        }
      } catch (whereError) {
        console.error('where 查询失败:', whereError);
        console.error('where 查询失败 message:', whereError.message);
      }
    }
    
    // 尝试查询整个集合，看看有哪些内容
    try {
      console.log('尝试查询整个 contents 集合');
      const contentsCollection = db.collection('contents');
      const allResult = await contentsCollection.get();
      console.log('集合查询结果数量:', allResult.data.length);
      console.log('集合查询结果:', allResult.data);
      
      // 打印每个文档的 _id，以便与传入的 contentId 比较
      console.log('集合中的文档 _id 列表:');
      allResult.data.forEach((doc, index) => {
        console.log(`文档 ${index}: _id = ${doc._id}, 类型 = ${typeof doc._id}`);
        console.log(`与传入的 contentId 比较: ${doc._id === contentId}, 传入的 contentId = ${contentId}`);
      });
    } catch (allError) {
      console.error('集合查询失败:', allError);
    }
    
    // 如果所有查询都失败，返回内容不存在
    console.error('所有查询都失败，返回内容不存在');
    return {
      success: false,
      message: '内容不存在',
      contentId: contentId,
      contentIdType: typeof contentId,
      contentIdLength: contentId.length
    };
  } catch (error) {
    console.error('获取内容详情失败', error);
    console.error('获取内容详情失败 message:', error.message);
    console.error('获取内容详情失败 stack:', error.stack);
    
    return {
      success: false,
      data: null,
      message: '获取内容详情失败',
      error: error.message,
      stack: error.stack
    };
  }
};
