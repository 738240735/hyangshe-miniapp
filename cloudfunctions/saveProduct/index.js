// cloudfunctions/saveProduct/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const productsCollection = db.collection('products');

exports.main = async (event, context) => {
  try {
    console.log('云函数接收到的参数:', event);
    const { _id, name, category, price, description } = event;
    
    console.log('解析后的参数:', { _id, name, category, price, description });
    
    if (!name || price === undefined || price === null) {
      console.log('参数验证失败:', { name: !!name, category: !!category, price: price !== undefined && price !== null });
      return {
        success: false,
        message: '请填写商品名称和价格'
      };
    }
    
    // 确保分类存在，默认为housekeeping
    const finalCategory = category || 'housekeeping';
    
    if (_id) {
      // 更新商品
      await productsCollection.doc(_id).update({
        data: {
          name,
          category: finalCategory,
          price: Number(price),
          description,
          updatedAt: new Date()
        }
      });
      
      // 记录操作日志
      await db.collection('adminLogs').add({
        data: {
          adminId: event.adminId,
          username: event.username,
          action: 'updateProduct',
          productId: _id,
          name: name,
          category: finalCategory,
          price: Number(price),
          timestamp: new Date(),
          status: 'success'
        }
      });
    } else {
      // 添加商品
      const result = await productsCollection.add({
        data: {
          name,
          category: finalCategory,
          price: Number(price),
          description,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      });
      
      // 记录操作日志
      await db.collection('adminLogs').add({
        data: {
          adminId: event.adminId,
          username: event.username,
          action: 'createProduct',
          productId: result._id,
          name: name,
          category: finalCategory,
          price: Number(price),
          timestamp: new Date(),
          status: 'success'
        }
      });
    }
    
    return {
      success: true
    };
  } catch (error) {
    console.error('保存商品失败:', error);
    
    // 记录错误日志
    try {
      await db.collection('adminLogs').add({
        data: {
          adminId: event.adminId,
          username: event.username,
          action: event._id ? 'updateProduct' : 'createProduct',
          productId: event._id || '未知',
          name: event.name || '未知',
          category: event.category || '未知',
          price: event.price || 0,
          timestamp: new Date(),
          status: 'error',
          error: error.message
        }
      });
    } catch (logError) {
      console.error('记录保存商品错误日志失败:', logError);
    }
    
    return {
      success: false,
      message: '保存商品失败'
    };
  }
};