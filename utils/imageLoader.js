// utils/imageLoader.js
const CacheManager = require('./cache.js');

/**
 * 图片加载工具类
 * 提供图片预加载、压缩、缓存等功能
 */
const ImageLoader = {
  /**
   * 预加载图片
   * @param {array} urls - 图片URL数组
   * @returns {Promise} 预加载完成的Promise
   */
  preload(urls) {
    return new Promise((resolve, reject) => {
      if (!Array.isArray(urls)) {
        reject(new Error('urls must be an array'));
        return;
      }

      const total = urls.length;
      if (total === 0) {
        resolve();
        return;
      }

      let loaded = 0;
      let errors = [];

      urls.forEach(url => {
        if (!url) {
          loaded++;
          if (loaded === total) {
            resolve({ loaded, errors });
          }
          return;
        }

        const image = wx.createImage();
        image.onload = () => {
          loaded++;
          if (loaded === total) {
            resolve({ loaded, errors });
          }
        };
        image.onerror = () => {
          errors.push(url);
          loaded++;
          if (loaded === total) {
            resolve({ loaded, errors });
          }
        };
        image.src = url;
      });
    });
  },

  /**
   * 压缩图片
   * @param {string} filePath - 图片本地路径
   * @param {object} options - 压缩选项
   * @returns {Promise} 压缩后的图片路径
   */
  compressImage(filePath, options = {}) {
    return new Promise((resolve, reject) => {
      wx.compressImage({
        src: filePath,
        quality: options.quality || 80,
        success: res => {
          resolve(res.tempFilePath);
        },
        fail: error => {
          reject(error);
        }
      });
    });
  },

  /**
   * 选择图片并压缩
   * @param {object} options - 选择图片选项
   * @returns {Promise} 选择并压缩后的图片信息
   */
  async chooseAndCompressImage(options = {}) {
    try {
      const res = await wx.chooseImage({
        count: options.count || 1,
        sizeType: options.sizeType || ['compressed'],
        sourceType: options.sourceType || ['album', 'camera'],
        ...options
      });

      const compressedImages = [];
      for (const filePath of res.tempFilePaths) {
        const compressedPath = await this.compressImage(filePath, options.compressOptions);
        compressedImages.push({
          originalPath: filePath,
          compressedPath
        });
      }

      return {
        tempFilePaths: compressedImages.map(img => img.compressedPath),
        tempFiles: compressedImages.map(img => ({
          path: img.compressedPath,
          size: 0 // 压缩后的大小需要另外获取
        })),
        compressedImages
      };
    } catch (error) {
      throw error;
    }
  },

  /**
   * 获取图片信息
   * @param {string} src - 图片URL或本地路径
   * @returns {Promise} 图片信息
   */
  getImageInfo(src) {
    return new Promise((resolve, reject) => {
      wx.getImageInfo({
        src,
        success: resolve,
        fail: reject
      });
    });
  },

  /**
   * 缓存图片到本地
   * @param {string} url - 图片URL
   * @param {string} key - 缓存键
   * @returns {Promise} 本地缓存路径
   */
  async cacheImage(url, key) {
    try {
      // 先检查缓存
      const cachedPath = CacheManager.get(`image_${key}`);
      if (cachedPath) {
        return cachedPath;
      }

      // 下载图片
      const res = await new Promise((resolve, reject) => {
        wx.downloadFile({
          url,
          success: resolve,
          fail: reject
        });
      });

      if (res.statusCode === 200) {
        // 缓存图片路径
        CacheManager.set(`image_${key}`, res.tempFilePath, 7 * 24 * 60 * 60);
        return res.tempFilePath;
      } else {
        throw new Error('下载图片失败');
      }
    } catch (error) {
      throw error;
    }
  },

  /**
   * 清除图片缓存
   * @param {string} key - 缓存键，不指定则清除所有图片缓存
   */
  clearImageCache(key) {
    if (key) {
      CacheManager.remove(`image_${key}`);
    } else {
      // 清除所有图片缓存
      try {
        const keys = wx.getStorageInfoSync().keys;
        keys.forEach(k => {
          if (k.startsWith('image_')) {
            CacheManager.remove(k);
          }
        });
      } catch (error) {
        console.error('清除图片缓存失败', error);
      }
    }
  },

  /**
   * 生成图片占位符
   * @param {number} width - 宽度
   * @param {number} height - 高度
   * @param {string} color - 背景颜色
   * @returns {string} 占位符图片URL
   */
  generatePlaceholder(width, height, color = '#f0f0f0') {
    return `data:image/svg+xml;base64,${wx.arrayBufferToBase64(
      new TextEncoder().encode(
        `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="${color}"/></svg>`
      )
    )}`;
  }
};

module.exports = ImageLoader;