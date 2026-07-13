// cloudfunctions/updateUserInfo/securityCheck.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

/**
 * 检测文本内容是否安全
 * @param {string} content - 要检测的文本内容
 * @returns {Promise<boolean>} - 返回检测结果，true表示安全，false表示不安全
 */
exports.checkText = async function(content) {
  try {
    if (!content || typeof content !== 'string') {
      return true; // 空内容或非字符串默认为安全
    }
    
    const result = await cloud.openapi.security.msgSecCheck({
      content: content
    });
    
    return result.result.suggest === 'pass';
  } catch (error) {
    console.error('文本安全检测失败', error);
    // 检测失败时默认返回安全，避免影响正常业务流程
    return true;
  }
};

/**
 * 检测图片内容是否安全
 * @param {string} mediaId - 图片的云文件ID
 * @returns {Promise<boolean>} - 返回检测结果，true表示安全，false表示不安全
 */
exports.checkImage = async function(mediaId) {
  try {
    if (!mediaId) {
      return true; // 没有图片默认为安全
    }
    
    const result = await cloud.openapi.security.imgSecCheck({
      media: {
        mediaId: mediaId
      }
    });
    
    return result.result.suggest === 'pass';
  } catch (error) {
    console.error('图片安全检测失败', error);
    // 检测失败时默认返回安全，避免影响正常业务流程
    return true;
  }
};

/**
 * 批量检测文本内容
 * @param {Array<string>} texts - 要检测的文本数组
 * @returns {Promise<boolean>} - 返回检测结果，true表示全部安全，false表示存在不安全内容
 */
exports.checkTexts = async function(texts) {
  if (!Array.isArray(texts)) {
    return true;
  }
  
  for (const text of texts) {
    const isSafe = await this.checkText(text);
    if (!isSafe) {
      return false;
    }
  }
  
  return true;
};