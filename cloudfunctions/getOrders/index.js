// cloudfunctions/getOrders/index.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const ordersCollection = db.collection('orders');

exports.main = async (event, context) => {
  try {
    console.log('=== 获取订单开始 ===');
    console.log('事件参数:', event);
    console.log('上下文参数:', context);
    
    // 直接从 event 中获取 orderId，不使用解构赋值
    const orderId = event.orderId;
    const page = event.page || 1;
    const size = event.size || 20;
    const status = event.status || '';
    
    console.log('orderId:', orderId);
    console.log('orderId 类型:', typeof orderId);
    console.log('orderId 是否存在:', orderId !== undefined && orderId !== null && orderId !== '');
    console.log('orderId 长度:', orderId ? orderId.length : 0);
    console.log('page:', page);
    console.log('size:', size);
    console.log('status:', status);
    
    // 获取当前用户的openid
    const wxContext = cloud.getWXContext();
    const openid = wxContext.OPENID;
    const elderId = event.elderId;
    
    // 检查用户是否登录（openid存在且不为空）
    if (!openid && !elderId && !event.isAdmin) {
      return {
        success: false,
        message: '请先登录'
      };
    }
    
    // 如果提供了 orderId，返回单个订单详情
    if (orderId) {
      console.log('获取单个订单详情，orderId:', orderId);
      
      try {
        // 尝试使用 doc 查询
        console.log('尝试使用 doc 查询');
        const orderResult = await ordersCollection.doc(orderId).get();
        console.log('订单查询结果:', orderResult);
        console.log('订单数据:', orderResult.data);
        console.log('订单数据是否存在:', orderResult.data !== undefined && orderResult.data !== null);
        
        if (orderResult.data) {
          console.log('获取订单详情成功:', orderResult.data);
          // 转换订单数据，确保字段名与前端一致
          const formattedOrder = {
            ...orderResult.data,
            orderId: orderResult.data._id, // 添加 orderId 字段，与前端保持一致
            serviceAddress: orderResult.data.address || orderResult.data.serviceAddress || '未设置', // 转换 address 为 serviceAddress
            serviceDescription: orderResult.data.notes || orderResult.data.serviceDescription || '无', // 转换 notes 为 serviceDescription
            amount: orderResult.data.amount || orderResult.data.price || orderResult.data.rating || 0, // 服务价格，优先使用 amount 字段
            paymentStatus: orderResult.data.paymentStatus || 'unpaid', // 支付状态
            contactPhone: orderResult.data.contactPhone || '未设置', // 联系电话
            contactName: orderResult.data.contactName || orderResult.data.userName || '未设置', // 联系人
            contactAddress: orderResult.data.address || orderResult.data.serviceAddress || '未设置', // 联系地址
            serviceName: orderResult.data.serviceType || '未知', // 服务名称
            creatorInfo: orderResult.data.creatorInfo || null, // 创建者信息
            elderInfo: orderResult.data.elderInfo || null, // 老人信息
            // 确保 createdAt 字段存在
            createdAt: orderResult.data.createdAt || orderResult.data.createTime || new Date().toISOString(),
            // 确保 status 字段存在
            status: orderResult.data.status || 'pending'
          };
          console.log('格式化后的订单数据:', formattedOrder);
          console.log('格式化后的订单数据 createdAt:', formattedOrder.createdAt);
          console.log('格式化后的订单数据 status:', formattedOrder.status);
          return {
            success: true,
            data: formattedOrder
          };
        } else {
          console.error('订单不存在，orderId:', orderId);
          return {
            success: false,
            message: '订单不存在'
          };
        }
      } catch (orderError) {
        console.error('查询订单失败:', orderError);
        console.error('查询订单失败消息:', orderError.message);
        console.error('查询订单失败堆栈:', orderError.stack);
        
        // 尝试使用 where 查询
        console.log('尝试使用 where 查询');
        try {
          const whereResult = await ordersCollection.where({ _id: orderId }).get();
          console.log('where 查询结果:', whereResult);
          console.log('where 查询数据长度:', whereResult.data.length);
          
          if (whereResult.data.length > 0) {
            console.log('获取订单详情成功（where 查询）:', whereResult.data[0]);
            // 转换订单数据，确保字段名与前端一致
          const formattedOrder = {
            ...whereResult.data[0],
            orderId: whereResult.data[0]._id, // 添加 orderId 字段，与前端保持一致
            serviceAddress: whereResult.data[0].address || whereResult.data[0].serviceAddress || '未设置', // 转换 address 为 serviceAddress
            serviceDescription: whereResult.data[0].notes || whereResult.data[0].serviceDescription || '无', // 转换 notes 为 serviceDescription
            amount: whereResult.data[0].amount || whereResult.data[0].price || whereResult.data[0].rating || 0, // 服务价格，优先使用 amount 字段
            paymentStatus: whereResult.data[0].paymentStatus || 'unpaid', // 支付状态
            contactPhone: whereResult.data[0].contactPhone || '未设置', // 联系电话
            contactName: whereResult.data[0].contactName || whereResult.data[0].userName || '未设置', // 联系人
            contactAddress: whereResult.data[0].address || whereResult.data[0].serviceAddress || '未设置', // 联系地址
            serviceName: whereResult.data[0].serviceType || '未知', // 服务名称
            creatorInfo: whereResult.data[0].creatorInfo || null, // 创建者信息
            elderInfo: whereResult.data[0].elderInfo || null, // 老人信息
            // 确保 createdAt 字段存在
            createdAt: whereResult.data[0].createdAt || whereResult.data[0].createTime || new Date().toISOString(),
            // 确保 status 字段存在
            status: whereResult.data[0].status || 'pending'
          };
            console.log('格式化后的订单数据:', formattedOrder);
            console.log('格式化后的订单数据 createdAt:', formattedOrder.createdAt);
            console.log('格式化后的订单数据 status:', formattedOrder.status);
            return {
              success: true,
              data: formattedOrder
            };
          } else {
            console.error('订单不存在（where 查询），orderId:', orderId);
            return {
              success: false,
              message: '订单不存在'
            };
          }
        } catch (whereError) {
          console.error('where 查询失败:', whereError);
          console.error('where 查询失败消息:', whereError.message);
          return {
            success: false,
            message: '查询订单失败',
            error: whereError.message
          };
        }
      }
    }
    
    // 否则返回订单列表
    console.log('获取订单列表');
    // 构建查询条件
    let query = ordersCollection;
    
    // 筛选条件
    if (elderId) {
      // 如果提供了elderId，查询指定老人的订单
      // 先根据elderId获取老人的openid
      try {
        const elderResult = await db.collection('users').doc(elderId).get();
        if (elderResult.data) {
          const elderOpenid = elderResult.data.openid;
          console.log('老人OpenID:', elderOpenid);
          
          // 构建查询条件
          const queryConditions = [];
          
          // 如果老人有openid，添加openid条件
          if (elderOpenid) {
            queryConditions.push({ openid: elderOpenid });
          }
          
          // 添加userId条件
          queryConditions.push({ userId: elderId });
          
          // 添加elderId条件
          queryConditions.push({ elderId: elderId });
          
          // 查询指定老人的订单
          query = query.where({ $or: queryConditions });
          console.log('订单查询条件:', { $or: queryConditions });
        } else {
          console.log('老人信息不存在，直接查询elderId');
          // 老人信息不存在，直接查询elderId
          query = query.where({ elderId: elderId });
        }
      } catch (error) {
        console.error('获取老人信息失败:', error);
        // 获取老人信息失败，直接查询elderId
        query = query.where({ elderId: elderId });
      }
    } else if (event.isAdmin) {
      // 如果是管理员，查询所有订单
      console.log('管理员查询所有订单');
      // 不添加任何筛选条件，查询所有订单
    } else {
      // 否则查询当前用户的订单
      query = query.where({ openid });
    }
    
    // 如果有状态筛选
    if (status) {
      query = query.where({ status });
    }
    
    // 计算偏移量
    const offset = (page - 1) * size;
    
    // 获取订单列表
    const ordersResult = await query
      .orderBy('createdAt', 'desc')
      .skip(offset)
      .limit(size)
      .get();
    
    console.log('订单列表查询结果:', ordersResult);
    console.log('订单列表数据:', ordersResult.data);
    console.log('订单列表数量:', ordersResult.data.length);
    
    // 转换订单列表数据，确保字段名与前端一致
    const formattedOrders = ordersResult.data.map(order => ({
      ...order,
      orderId: order._id, // 添加 orderId 字段，与前端保持一致
      serviceAddress: order.address || order.serviceAddress || '未设置', // 转换 address 为 serviceAddress
      serviceDescription: order.notes || order.serviceDescription || '无', // 转换 notes 为 serviceDescription
      amount: order.amount || order.price || order.rating || 0, // 服务价格，优先使用 amount 字段
      paymentStatus: order.paymentStatus || 'unpaid', // 支付状态
      contactPhone: order.contactPhone || '未设置', // 联系电话
      contactName: order.contactName || order.userName || '未设置', // 联系人
      contactAddress: order.address || order.serviceAddress || '未设置', // 联系地址
      serviceName: order.serviceType || '未知', // 服务名称
      creatorInfo: order.creatorInfo || null, // 创建者信息
      elderInfo: order.elderInfo || null, // 老人信息
      // 确保 createdAt 字段存在
      createdAt: order.createdAt || order.createTime || new Date().toISOString(),
      // 确保 status 字段存在
      status: order.status || 'pending'
    }));
    console.log('格式化后的订单列表:', formattedOrders);
    // 检查每个订单的 createdAt 和 status 字段
    formattedOrders.forEach((order, index) => {
      console.log(`订单 ${index} createdAt:`, order.createdAt);
      console.log(`订单 ${index} status:`, order.status);
    });
    
    return {
      success: true,
      orders: formattedOrders
    };
  } catch (error) {
    console.error('获取订单失败', error);
    console.error('获取订单失败消息:', error.message);
    console.error('获取订单失败堆栈:', error.stack);
    return {
      success: false,
      message: '获取订单失败',
      error: error.message
    };
  }
};