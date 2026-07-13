// cloudfunctions/getProducts/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const productsCollection = db.collection('products');

exports.main = async (event, context) => {
  try {
    const result = await productsCollection.get();
    
    return {
      success: true,
      products: result.data
    };
  } catch (error) {
    console.error('获取商品失败:', error);
    return {
      success: false,
      message: '获取商品失败'
    };
  }
};