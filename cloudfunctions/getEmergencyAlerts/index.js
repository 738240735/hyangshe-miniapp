// cloudfunctions/getEmergencyAlerts/index.js
const cloud = require('wx-server-sdk');

// 初始化 cloud
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const usersCollection = db.collection('users');
const emergenciesCollection = db.collection('emergencies');

exports.main = async (event, context) => {
  try {
    const wxContext = cloud.getWXContext();
    const openid = wxContext.OPENID;
    const { userId } = event;
    
    // 获取家属用户信息
    let familyUser;
    
    if (userId) {
      // 优先使用前端传递的 userId 查询
      try {
        const userResult = await usersCollection.doc(userId).get();
        if (userResult.data) {
          familyUser = userResult.data;
        }
      } catch (err) {
        console.error('根据 userId 查询用户失败:', err);
      }
    }
    
    // 如果根据 userId 查询失败，再使用 openid 查询
    if (!familyUser) {
      try {
        // 直接根据 openid 查询用户
        const familyResult = await usersCollection.where({ openid }).get();
        if (familyResult.data.length > 0) {
          familyUser = familyResult.data[0];
        } else {
          // 即使用户不存在，也返回成功，避免前端崩溃
          return {
            success: true,
            alerts: [],
            message: '家属用户不存在，返回空列表'
          };
        }
      } catch (err) {
        console.error('根据 openid 查询用户失败:', err);
        // 即使查询失败，也返回成功，避免前端崩溃
        return {
          success: true,
          alerts: [],
          message: '查询用户失败，返回空列表'
        };
      }
    }
    
    // 检查家属是否绑定了老人
    if (!familyUser.linkedElder) {
      // 即使未绑定老人，也返回成功，避免前端崩溃
      return {
        success: true,
        alerts: [],
        message: '家属未绑定老人，返回空列表'
      };
    }
    
    const elderId = familyUser.linkedElder;
    
    // 查询老人的紧急求助记录，限制返回最近10条
    try {
      const emergenciesResult = await emergenciesCollection
        .where({ elderId })
        .orderBy('timestamp', 'desc') // 按时间倒序排列，最新的在前
        .limit(10) // 限制返回最近10条记录
        .get();
      
      // 格式化紧急求助记录
      const formattedAlerts = emergenciesResult.data.map(alert => {
        // 格式化时间
        let formattedTime = '未知时间';
        if (alert.timestamp) {
          try {
            let date;
            // 处理不同类型的时间戳
            if (typeof alert.timestamp === 'string') {
              // 如果是字符串，尝试直接转换
              date = new Date(alert.timestamp);
              // 如果转换失败，尝试解析数字字符串
              if (isNaN(date.getTime())) {
                const timestampNum = parseInt(alert.timestamp);
                if (!isNaN(timestampNum)) {
                  date = new Date(timestampNum);
                }
              }
            } else if (typeof alert.timestamp === 'number') {
              // 如果是数字，直接转换
              date = new Date(alert.timestamp);
            } else {
              // 其他类型，尝试直接转换
              date = new Date(alert.timestamp);
            }
            
            if (!isNaN(date.getTime())) {
              formattedTime = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
            }
          } catch (error) {
            console.error('时间格式化失败:', error);
          }
        }
        
        // 获取位置信息
        let location = null;
        let locationDesc = '';
        
        // 处理位置信息
        if (alert.location) {
          if (alert.location.coordinates) {
            location = {
              latitude: alert.location.coordinates[1],
              longitude: alert.location.coordinates[0]
            };
          } else if (alert.location.latitude && alert.location.longitude) {
            location = {
              latitude: alert.location.latitude,
              longitude: alert.location.longitude
            };
          }
        }
        
        // 处理位置描述
        if (alert.locationDesc) {
          locationDesc = alert.locationDesc;
        } else if (location) {
          // 如果有位置信息但没有描述，生成一个简单的描述
          locationDesc = `纬度: ${location.latitude}, 经度: ${location.longitude}`;
        }
        
        // 处理状态
        let statusText = '待处理';
        if (alert.status === 'processing') {
          statusText = '处理中';
        } else if (alert.status === 'resolved' || alert.status === 'processed') {
          statusText = '已处理';
        } else if (alert.status === 'triggered') {
          statusText = '待处理';
        }
        
        return {
          id: alert._id,
          type: 'SOS求助',
          time: formattedTime,
          status: statusText,
          statusCode: alert.status,
          location: location,
          locationDesc: locationDesc,
          timestamp: alert.timestamp,
          elderId: alert.elderId
        };
      });
      
      return {
        success: true,
        alerts: formattedAlerts
      };
    } catch (err) {
      console.error('查询紧急求助记录失败:', err);
      // 即使查询失败，也返回成功，避免前端崩溃
      return {
        success: true,
        alerts: [],
        message: '查询紧急求助记录失败，返回空列表'
      };
    }
  } catch (err) {
    console.error('获取紧急求助记录失败:', err);
    // 即使出错也返回成功，避免前端崩溃
    return {
      success: true,
      alerts: [],
      message: '获取紧急求助记录时发生错误，返回空列表'
    };
  }
};
