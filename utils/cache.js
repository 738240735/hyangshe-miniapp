// utils/cache.js

/**
 * 缓存管理工具类
 * 提供统一的缓存操作接口，支持过期时间设置
 */
const CacheManager = {
  /**
   * 设置缓存
   * @param {string} key - 缓存键
   * @param {any} value - 缓存值
   * @param {number} expire - 过期时间（秒），默认7天
   */
  set(key, value, expire = 7 * 24 * 60 * 60) {
    try {
      // 验证参数
      if (!key || typeof key !== 'string') {
        console.error('缓存键不能为空');
        return false;
      }
      
      // 验证过期时间
      if (typeof expire !== 'number' || expire < 0) {
        console.error('过期时间必须为正数');
        return false;
      }
      
      // 尝试序列化值，确保可以存储
      try {
        JSON.stringify(value);
      } catch (serializeError) {
        console.error('缓存值无法序列化', serializeError);
        return false;
      }
      
      const data = {
        value,
        expire: Date.now() + expire * 1000,
        timestamp: Date.now()
      };
      wx.setStorageSync(key, data);
      return true;
    } catch (error) {
      console.error('设置缓存失败', error);
      // 处理存储容量不足的情况
      if (error.errMsg && error.errMsg.includes('storage capacity')) {
        console.error('存储容量不足，尝试清除部分缓存');
        // 可以在这里添加清理策略，例如清除过期缓存
      }
      return false;
    }
  },

  /**
   * 获取缓存
   * @param {string} key - 缓存键
   * @param {any} defaultValue - 默认值，当缓存不存在或过期时返回
   * @returns {any} 缓存值或默认值
   */
  get(key, defaultValue = null) {
    try {
      const data = wx.getStorageSync(key);
      if (!data) {
        return defaultValue;
      }

      // 检查是否过期
      if (Date.now() > data.expire) {
        this.remove(key);
        return defaultValue;
      }

      return data.value;
    } catch (error) {
      console.error('获取缓存失败', error);
      return defaultValue;
    }
  },

  /**
   * 删除缓存
   * @param {string} key - 缓存键
   * @returns {boolean} 是否删除成功
   */
  remove(key) {
    try {
      wx.removeStorageSync(key);
      return true;
    } catch (error) {
      console.error('删除缓存失败', error);
      return false;
    }
  },

  /**
   * 清空所有缓存
   * @returns {boolean} 是否清空成功
   */
  clear() {
    try {
      // 尝试清除所有缓存
      wx.clearStorageSync();
      return true;
    } catch (error) {
      console.error('清空缓存失败', error);
      // 尝试逐个清除重要缓存项
      try {
        const keys = ['userInfo', 'openid', 'adminToken', 'tokenExpiry', 'adminInfo', 'healthData', 'medications', 'activities'];
        keys.forEach(key => {
          try {
            wx.removeStorageSync(key);
          } catch (e) {
            console.error(`清除缓存项 ${key} 失败`, e);
          }
        });
        return true;
      } catch (e) {
        console.error('逐个清除缓存失败', e);
        return false;
      }
    }
  },

  /**
   * 检查缓存是否存在且未过期
   * @param {string} key - 缓存键
   * @returns {boolean} 是否存在且未过期
   */
  has(key) {
    try {
      const data = wx.getStorageSync(key);
      if (!data) {
        return false;
      }
      return Date.now() <= data.expire;
    } catch (error) {
      console.error('检查缓存失败', error);
      return false;
    }
  },

  /**
   * 获取缓存信息
   * @param {string} key - 缓存键
   * @returns {object|null} 缓存信息，包含value、expire、timestamp
   */
  getInfo(key) {
    try {
      return wx.getStorageSync(key);
    } catch (error) {
      console.error('获取缓存信息失败', error);
      return null;
    }
  },

  /**
   * 批量设置缓存
   * @param {object} items - 缓存项对象，键值对形式
   * @param {number} expire - 过期时间（秒）
   */
  setMultiple(items, expire = 7 * 24 * 60 * 60) {
    try {
      Object.keys(items).forEach(key => {
        this.set(key, items[key], expire);
      });
      return true;
    } catch (error) {
      console.error('批量设置缓存失败', error);
      return false;
    }
  },

  /**
   * 批量获取缓存
   * @param {array} keys - 缓存键数组
   * @returns {object} 缓存值对象，键值对形式
   */
  getMultiple(keys) {
    try {
      const result = {};
      keys.forEach(key => {
        result[key] = this.get(key);
      });
      return result;
    } catch (error) {
      console.error('批量获取缓存失败', error);
      return {};
    }
  },

  /**
   * 批量删除缓存
   * @param {array} keys - 缓存键数组
   */
  removeMultiple(keys) {
    try {
      keys.forEach(key => {
        this.remove(key);
      });
      return true;
    } catch (error) {
      console.error('批量删除缓存失败', error);
      return false;
    }
  },

  /**
   * 设置永久缓存（不过期）
   * @param {string} key - 缓存键
   * @param {any} value - 缓存值
   */
  setForever(key, value) {
    // 使用一个很远的过期时间
    return this.set(key, value, 365 * 24 * 60 * 60 * 10);
  },

  /**
   * 缓存网络请求结果
   * @param {string} url - 请求URL
   * @param {function} requestFn - 请求函数
   * @param {number} expire - 过期时间（秒）
   * @returns {Promise<any>} 请求结果
   */
  async cacheRequest(url, requestFn, expire = 5 * 60) {
    const cacheKey = `request_${url}`;
    
    // 先尝试从缓存获取
    const cachedData = this.get(cacheKey);
    if (cachedData) {
      return cachedData;
    }
    
    // 缓存不存在，执行请求
    try {
      const result = await requestFn();
      // 缓存请求结果
      this.set(cacheKey, result, expire);
      return result;
    } catch (error) {
      console.error('请求失败', error);
      throw error;
    }
  }
};

module.exports = CacheManager;