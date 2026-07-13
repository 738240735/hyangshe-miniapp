// cloudfunctions/createOrder/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const usersCollection = db.collection('users');
const ordersCollection = db.collection('orders');

exports.main = async (event, context) => {
  try {
    const wxContext = cloud.getWXContext();
    const openid = wxContext.OPENID;
    
    // 获取用户信息
    const userResult = await usersCollection.where({ openid }).get();
    if (userResult.data.length === 0) {
      return {
        success: false,
        message: '用户不存在'
      };
    }
    
    const user = userResult.data[0];
    
    // 验证订单数据
    const { serviceType, serviceDate, serviceTime, address, notes } = event;
    
    if (!serviceType || !serviceDate || !serviceTime) {
      return {
        success: false,
        message: '请填写完整的订单信息'
      };
    }
    
    // 确定使用的openid
    let orderOpenid = openid;
    let orderUserId = user._id;
    let orderUserName = user.realName || user.nickname;
    let orderAddress = address || user.address;
    let orderContactPhone = user.phone || '';
    let orderContactName = user.realName || user.nickname || '';
    let creatorInfo = null;
    let elderInfo = null;
    
    // 如果是家属用户，并且提供了elderId，使用老人的信息
    if (user.role === 'family' && event.elderId) {
      const elderResult = await usersCollection.doc(event.elderId).get();
      if (elderResult.data) {
        const elder = elderResult.data;
        orderOpenid = elder.openid;
        orderUserId = elder._id;
        orderUserName = elder.realName || elder.nickname;
        orderAddress = address || elder.address;
        orderContactPhone = elder.phone || user.phone || '';
        orderContactName = elder.realName || elder.nickname || user.realName || user.nickname || '';
        
        // 记录创建者信息（家属用户）
        creatorInfo = {
          userId: user._id,
          openid: user.openid,
          userName: user.realName || user.nickname,
          role: user.role
        };
        
        // 记录老人信息
        elderInfo = {
          userId: elder._id,
          openid: elder.openid,
          userName: elder.realName || elder.nickname
        };
      }
    }
    
    // 创建订单
    const newOrder = {
      userId: orderUserId,
      openid: orderOpenid,
      userName: orderUserName,
      serviceType: serviceType, // 家政/送餐
      serviceDate: serviceDate,
      serviceTime: serviceTime,
      address: orderAddress,
      notes: notes || '',
      status: 'pending', // 待处理
      rating: 0,
      amount: event.amount || 0, // 服务价格
      paymentStatus: event.paymentStatus || 'unpaid', // 支付状态
      contactPhone: orderContactPhone, // 联系电话
      contactName: orderContactName, // 联系人
      creatorInfo: creatorInfo, // 创建者信息（家属用户）
      elderInfo: elderInfo, // 老人信息
      elderId: event.elderId, // 直接存储老人ID，方便查询
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    console.log('创建订单数据:', newOrder);
    
    // 创建订单
    const createResult = await ordersCollection.add({ data: newOrder });
    
    // 更新用户状态为活跃
    await usersCollection.doc(user._id).update({
      data: {
        status: 'active',
        updatedAt: new Date()
      }
    });
    
    console.log('订单创建成功', createResult._id);
    
    return {
      success: true,
      message: '订单创建成功',
      orderId: createResult._id,
      order: {
        ...newOrder,
        _id: createResult._id
      }
    };
  } catch (error) {
    console.error('订单创建失败', error);
    return {
      success: false,
      message: '订单创建失败',
      error: error.message
    };
  }
};