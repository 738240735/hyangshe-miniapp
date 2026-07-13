// utils/passwordValidator.js

/**
 * 密码验证工具类
 * 提供密码强度检查和验证功能
 */
const PasswordValidator = {
  /**
   * 验证密码强度
   * @param {string} password - 密码
   * @returns {object} 验证结果
   */
  validate(password) {
    if (!password || typeof password !== 'string') {
      return {
        valid: false,
        message: '密码不能为空',
        strength: 0
      };
    }

    if (password.length < 6) {
      return {
        valid: false,
        message: '密码长度至少6位',
        strength: 0
      };
    }

    if (password.length > 20) {
      return {
        valid: false,
        message: '密码长度不能超过20位',
        strength: 0
      };
    }

    let strength = 0;
    const messages = [];

    // 检查是否包含数字
    if (/\d/.test(password)) {
      strength += 1;
    } else {
      messages.push('密码应包含数字');
    }

    // 检查是否包含小写字母
    if (/[a-z]/.test(password)) {
      strength += 1;
    } else {
      messages.push('密码应包含小写字母');
    }

    // 检查是否包含大写字母
    if (/[A-Z]/.test(password)) {
      strength += 1;
    } else {
      messages.push('密码应包含大写字母');
    }

    // 检查是否包含特殊字符
    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      strength += 1;
    } else {
      messages.push('密码应包含特殊字符');
    }

    // 检查是否包含连续重复字符
    if (/([a-zA-Z0-9])\1{2,}/.test(password)) {
      return {
        valid: false,
        message: '密码不能包含连续重复的字符',
        strength: strength
      };
    }

    // 检查是否包含空格
    if (/\s/.test(password)) {
      return {
        valid: false,
        message: '密码不能包含空格',
        strength: strength
      };
    }

    // 检查密码强度
    let strengthText = '弱';
    if (strength >= 4) {
      strengthText = '强';
    } else if (strength >= 2) {
      strengthText = '中';
    }

    if (messages.length > 0) {
      return {
        valid: false,
        message: messages.join('、'),
        strength: strength,
        strengthText: strengthText
      };
    }

    return {
      valid: true,
      message: '密码强度良好',
      strength: strength,
      strengthText: strengthText
    };
  },

  /**
   * 检查密码是否符合要求
   * @param {string} password - 密码
   * @returns {boolean} 是否符合要求
   */
  isValid(password) {
    const result = this.validate(password);
    return result.valid;
  },

  /**
   * 获取密码强度等级
   * @param {string} password - 密码
   * @returns {number} 强度等级 (0-4)
   */
  getStrength(password) {
    const result = this.validate(password);
    return result.strength;
  },

  /**
   * 获取密码强度文本
   * @param {string} password - 密码
   * @returns {string} 强度文本
   */
  getStrengthText(password) {
    const result = this.validate(password);
    return result.strengthText || '弱';
  },

  /**
   * 生成随机密码
   * @param {number} length - 密码长度
   * @returns {string} 随机密码
   */
  generatePassword(length = 8) {
    if (length < 6) length = 6;
    if (length > 20) length = 20;

    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()';
    let password = '';

    for (let i = 0; i < length; i++) {
      const randomIndex = Math.floor(Math.random() * chars.length);
      password += chars[randomIndex];
    }

    return password;
  },

  /**
   * 检查密码是否与确认密码一致
   * @param {string} password - 密码
   * @param {string} confirmPassword - 确认密码
   * @returns {boolean} 是否一致
   */
  isMatch(password, confirmPassword) {
    return password === confirmPassword;
  }
};

module.exports = PasswordValidator;