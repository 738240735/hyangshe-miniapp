# 智慧社区养老服务小程序 - 环境配置文档

## 1. 项目概述

本项目是一个基于微信小程序云开发的智慧社区养老服务平台，为老人、家属和管理员提供全方位的养老服务管理功能。

### 1.1 项目架构

```
├── 前端层 (小程序)
│   ├── 用户端：老人/家属服务功能
│   ├── 管理员端：后台管理功能
│   └── 子管理员端：部分管理权限
├── 服务层 (云函数)
│   ├── 用户认证与授权
│   ├── 数据管理与业务逻辑
│   └── 系统服务
└── 数据层 (云数据库)
    ├── 用户信息表
    ├── 健康数据
    ├── 订单与服务
    └── 系统日志
```

---

## 2. 环境依赖

### 2.1 核心依赖

| 依赖名称 | 版本 | 用途 |
|---------|------|------|
| wx-server-sdk | ~2.3.0 | 微信云开发SDK |
| crypto-js | ^4.2.0 | 数据加密 |
| echarts | ^6.0.0 | 数据可视化图表 |

### 2.2 package.json 配置

```json
{
  "dependencies": {
    "crypto-js": "^4.2.0",
    "echarts": "^6.0.0"
  }
}
```

---

## 3. 开发工具要求

### 3.1 必备工具

| 工具 | 版本要求 | 说明 |
|------|---------|------|
| 微信开发者工具 | >= 1.06.2003020 | 小程序开发IDE |
| Node.js | >= 14.0.0 | 云函数开发环境 |
| npm | >= 6.0.0 | 包管理工具 |

### 3.2 开发工具配置

**微信开发者工具设置：**
- 开启 ES6 转 ES5
- 开启 CSS 预处理器
- 开启代码压缩混淆
- 上传时自动压缩样式文件
- 上传时自动压缩脚本文件

---

## 4. 云开发环境配置

### 4.1 云环境信息

| 配置项 | 值 | 说明 |
|--------|-----|------|
| 云环境ID | `YOUR_CLOUD_ENV_ID` | 生产环境 |
| 云函数目录 | `cloudfunctions/` | 云函数存放路径 |
| 云存储目录 | `cloud://YOUR_CLOUD_ENV_ID/` | 资源存储 |

### 4.2 云初始化配置

**小程序端初始化 (app.js):**

```javascript
wx.cloud.init({
  env: 'YOUR_CLOUD_ENV_ID',
  traceUser: true,
});
```

**云函数端初始化:**

```javascript
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});
```

---

## 5. 项目结构

```
├── cloudfunctions/          # 云函数目录
│   ├── login/               # 用户登录
│   ├── auth/                # 认证相关
│   ├── adminLogin/          # 管理员登录
│   ├── createAdmin/         # 创建管理员
│   ├── getUsers/            # 获取用户列表
│   ├── getUserInfo/         # 获取用户信息
│   ├── updateUserInfo/      # 更新用户信息
│   ├── deleteUser/          # 删除用户
│   ├── getOrders/           # 获取订单列表
│   ├── createOrder/         # 创建订单
│   ├── updateOrderStatus/   # 更新订单状态
│   ├── getHealthRecords/    # 获取健康记录
│   ├── saveHealthData/      # 保存健康数据
│   ├── getMedications/      # 获取用药提醒
│   ├── addMedication/       # 添加用药提醒
│   ├── updateMedicationReminder/ # 更新用药提醒
│   ├── deleteMedication/    # 删除用药提醒
│   ├── getEmergencies/      # 获取紧急事件
│   ├── sendSOS/             # 发送紧急求助
│   ├── processEmergency/    # 处理紧急事件
│   ├── updateEmergencyStatus/ # 更新紧急事件状态
│   ├── getEmergencyAlerts/  # 获取紧急警报
│   ├── getContents/         # 获取内容列表
│   ├── getContentById/      # 获取内容详情
│   ├── deleteContent/       # 删除内容
│   ├── getNews/             # 获取新闻资讯
│   ├── getNotices/          # 获取通知公告
│   ├── getProducts/         # 获取服务产品
│   ├── saveProduct/         # 保存服务产品
│   ├── deleteProduct/       # 删除服务产品
│   ├── getAdmins/           # 获取管理员列表
│   ├── updateAdmin/         # 更新管理员信息
│   ├── deleteAdmin/         # 删除管理员
│   ├── resetAdminPassword/  # 重置管理员密码
│   ├── checkAdminWhitelist/ # 检查管理员白名单
│   ├── getAdminLogs/        # 获取管理员日志
│   ├── getDashboardData/    # 获取仪表盘数据
│   ├── bindElder/           # 家属绑定老人
│   └── deleteAccount/       # 删除账号

├── pages/                   # 页面目录
│   ├── index/               # 首页
│   ├── profile/             # 用户中心
│   ├── settings/            # 设置页面
│   ├── services/            # 服务页面
│   ├── notifications/       # 通知页面
│   ├── admin/               # 管理员子包
│   ├── sub-admin/           # 子管理员子包
│   ├── family/              # 家属子包
│   ├── agreement/           # 协议子包
│   └── auth/                # 认证子包

├── components/              # 公共组件
├── utils/                   # 工具函数
├── i18n/                    # 国际化配置
├── images/                  # 图片资源
└── packages/                # 第三方包
```

---

## 6. 配置文件说明

### 6.1 project.config.json

| 配置项 | 值 | 说明 |
|--------|-----|------|
| appid | `YOUR_APP_ID` | 小程序AppID |
| compileType | `miniprogram` | 编译类型 |
| libVersion | `3.14.2` | 基础库版本 |
| cloudfunctionRoot | `cloudfunctions/` | 云函数根目录 |
| projectArchitecture | `multiPlatform` | 多端架构 |

### 6.2 app.json 关键配置

**页面路由:**
- 首页: `pages/index/index`
- 用户中心: `pages/profile/profile`
- 设置页: `pages/settings/settings`
- 生活服务: `pages/services/lifeService/lifeService`
- 健康管理: `pages/services/healthManagement/healthManagement`
- 社区互动: `pages/services/community/community`

**权限配置:**
- `scope.userLocation`: 用于紧急求助时获取位置信息

**网络超时:**
- request: 10000ms
- downloadFile: 10000ms

---

## 7. 数据库集合结构

### 7.1 用户集合 (users)

| 字段名 | 类型 | 说明 |
|--------|------|------|
| _id | String | 文档ID |
| openid | String | 微信OpenID |
| uid | Number | 用户唯一标识 |
| nickname | String | 用户昵称 |
| avatarUrl | String | 头像URL |
| realName | String | 真实姓名 |
| role | String | 角色: elder/family/admin/subAdmin |
| bindingCode | String | 老人绑定邀请码 |
| linkedElder | String | 家属绑定的老人ID |
| emergencyContact | Object | 紧急联系人信息 |
| address | String | 住址 |
| createdAt | Date | 创建时间 |
| updatedAt | Date | 更新时间 |

### 7.2 订单集合 (orders)

| 字段名 | 类型 | 说明 |
|--------|------|------|
| _id | String | 文档ID |
| userId | String | 用户ID |
| productId | String | 服务产品ID |
| status | String | 订单状态 |
| amount | Number | 订单金额 |
| createdAt | Date | 创建时间 |
| updatedAt | Date | 更新时间 |

### 7.3 健康记录集合 (healthRecords)

| 字段名 | 类型 | 说明 |
|--------|------|------|
| _id | String | 文档ID |
| userId | String | 用户ID |
| type | String | 记录类型 |
| value | Number | 健康数值 |
| unit | String | 单位 |
| createdAt | Date | 创建时间 |

### 7.4 用药提醒集合 (medications)

| 字段名 | 类型 | 说明 |
|--------|------|------|
| _id | String | 文档ID |
| userId | String | 用户ID |
| name | String | 药品名称 |
| dosage | String | 服用剂量 |
| times | Array | 提醒时间列表 |
| createdAt | Date | 创建时间 |
| updatedAt | Date | 更新时间 |

### 7.5 紧急事件集合 (emergencies)

| 字段名 | 类型 | 说明 |
|--------|------|------|
| _id | String | 文档ID |
| userId | String | 用户ID |
| type | String | 事件类型 |
| description | String | 事件描述 |
| location | Object | 位置信息 |
| status | String | 处理状态 |
| processedBy | String | 处理人ID |
| createdAt | Date | 创建时间 |
| updatedAt | Date | 更新时间 |

### 7.6 服务产品集合 (products)

| 字段名 | 类型 | 说明 |
|--------|------|------|
| _id | String | 文档ID |
| name | String | 产品名称 |
| description | String | 产品描述 |
| price | Number | 价格 |
| category | String | 分类 |
| imageUrl | String | 图片URL |
| status | String | 状态 |
| createdAt | Date | 创建时间 |
| updatedAt | Date | 更新时间 |

### 7.7 内容集合 (contents)

| 字段名 | 类型 | 说明 |
|--------|------|------|
| _id | String | 文档ID |
| title | String | 标题 |
| content | String | 内容 |
| type | String | 类型: news/notice |
| author | String | 作者 |
| createdAt | Date | 创建时间 |
| updatedAt | Date | 更新时间 |

### 7.8 管理员集合 (admins)

| 字段名 | 类型 | 说明 |
|--------|------|------|
| _id | String | 文档ID |
| username | String | 用户名 |
| password | String | 密码(加密) |
| realName | String | 真实姓名 |
| role | String | 角色: super/admin/subAdmin |
| status | String | 状态 |
| token | String | 登录Token |
| tokenExpire | Date | Token过期时间 |
| createdAt | Date | 创建时间 |
| updatedAt | Date | 更新时间 |

### 7.9 管理员日志集合 (adminLogs)

| 字段名 | 类型 | 说明 |
|--------|------|------|
| _id | String | 文档ID |
| adminId | String | 管理员ID |
| action | String | 操作类型 |
| targetType | String | 操作对象类型 |
| targetId | String | 操作对象ID |
| detail | String | 操作详情 |
| ip | String | 操作IP |
| createdAt | Date | 创建时间 |

---

## 8. 部署流程

### 8.1 开发环境部署

1. **克隆项目**
   ```bash
   git clone <repository-url>
   cd project-directory
   ```

2. **安装依赖**
   ```bash
   npm install
   ```

3. **打开微信开发者工具**
   - 导入项目目录
   - 配置小程序AppID

4. **上传云函数**
   - 在云函数目录右键选择"上传并部署：云端安装依赖"
   - 逐个部署所有云函数

### 8.2 生产环境部署

1. **代码审查**
   - 确保所有云函数已正确部署
   - 验证数据库权限配置

2. **上传小程序代码**
   - 在微信开发者工具中点击"上传"
   - 填写版本号和项目备注

3. **提交审核**
   - 在微信公众平台提交审核
   - 等待审核通过后发布

---

## 9. 环境变量与敏感信息

### 9.1 安全注意事项

- 敏感配置（如密钥、API密钥）不应硬编码
- 使用云开发环境变量管理敏感信息
- 数据库访问权限需严格控制

### 9.2 云函数权限配置

每个云函数需配置正确的安全规则，确保：
- 普通用户只能访问自己的数据
- 管理员具有相应的管理权限
- 敏感操作需要身份验证

---

## 10. 运行时配置

### 10.1 全局数据 (app.js)

```javascript
globalData: {
  userInfo: null,      // 当前用户信息
  openid: null,        // 用户OpenID
  fontSize: 'medium',  // 字体大小设置
  version: '2.0.2'     // 应用版本号
}
```

### 10.2 缓存管理

使用 `CacheManager` 管理本地缓存：
- 登录状态缓存
- 用户偏好设置
- 临时数据存储

---

## 11. 版本历史

| 版本 | 日期 | 说明 |
|------|------|------|
| 2.0.2 | 2024-01-15 | 优化健康数据管理功能 |
| 2.0.1 | 2024-01-08 | 添加家属绑定功能 |
| 2.0.0 | 2023-12-20 | 重构管理员后台 |
| 1.0.0 | 2023-11-01 | 初始版本发布 |

---

**文档版本**: v1.0  
**创建日期**: 2024年  
**适用项目**: 智慧社区养老服务微信小程序