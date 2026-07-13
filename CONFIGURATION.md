# 智慧社区养老服务微信小程序 - 配置说明文档

## 1. 项目概述

本项目是一个微信小程序，用于智慧社区养老服务，包含以下核心功能模块：
- 老人端：首页、生活服务、健康管理、社区互动、个人中心
- 管理员端：用户管理、订单管理、内容管理、数据分析
- 家属端：老人健康监控、服务预约

## 2. 配置文件结构

```
├── project.config.json    # 微信开发者工具项目配置
├── project.private.config.json  # 开发者私有配置
├── app.json              # 小程序应用配置
├── app.js                # 应用入口（云开发初始化）
├── package.json          # Node.js 依赖配置
└── cloudfunctions/       # 云函数目录（每个云函数包含独立配置）
```

## 3. 核心配置文件详解

### 3.1 project.config.json

该文件定义了微信开发者工具的项目配置，关键配置项说明：

| 配置项 | 说明 | 当前值 |
|--------|------|--------|
| `appid` | 小程序唯一标识 | `YOUR_APP_ID` |
| `libVersion` | 微信小程序基础库版本 | `3.14.2` |
| `cloudfunctionRoot` | 云函数根目录 | `cloudfunctions/` |
| `compileType` | 编译类型 | `miniprogram`（小程序） |
| `projectArchitecture` | 项目架构 | `multiPlatform`（多平台） |

**编译设置（setting）**：

| 配置项 | 说明 | 当前值 |
|--------|------|--------|
| `es6` | ES6 转 ES5 | `true` |
| `postcss` | 样式自动补全 | `true` |
| `minified` | 代码压缩 | `true` |
| `uploadWithSourceMap` | 上传时包含 SourceMap | `true` |
| `minifyWXML` | WXML 压缩 | `true` |
| `minifyWXSS` | WXSS 压缩 | `true` |

**修改方式**：
```json
{
  "setting": {
    "es6": true,
    "minified": true
  },
  "appid": "你的小程序ID",
  "libVersion": "3.14.2",
  "cloudfunctionRoot": "cloudfunctions/"
}
```

### 3.2 app.json

该文件定义了小程序的全局配置，包括页面路由、窗口样式、tabBar、分包等。

**页面路由（pages）**：

主包页面列表：
- `pages/index/index` - 首页
- `pages/profile/profile` - 个人中心
- `pages/settings/settings` - 设置页
- `pages/services/lifeService/lifeService` - 生活服务
- `pages/services/healthManagement/healthManagement` - 健康管理
- `pages/services/community/community` - 社区互动

**窗口配置（window）**：

| 配置项 | 说明 | 当前值 |
|--------|------|--------|
| `navigationBarBackgroundColor` | 导航栏背景色 | `#4CAF50`（绿色） |
| `navigationBarTitleText` | 导航栏标题 | `慧养社` |
| `navigationBarTextStyle` | 导航栏文字颜色 | `white` |
| `backgroundColor` | 页面背景色 | `#f5f5f5` |

**TabBar 配置**：

```json
{
  "tabBar": {
    "custom": true,           // 使用自定义 tabBar
    "color": "#999",          // 未选中颜色
    "selectedColor": "#4CAF50", // 选中颜色
    "backgroundColor": "#ffffff"
  }
}
```

**分包配置（subPackages）**：

项目采用分包加载策略，优化首屏加载速度：

| 分包名 | 根目录 | 说明 |
|--------|--------|------|
| common | `packages/common` | 公共组件（如图表组件） |
| admin | `pages/admin` | 管理员端页面 |
| sub-admin | `pages/sub-admin` | 子管理员页面 |
| family | `pages/family` | 家属端页面 |
| agreement | `pages/agreement` | 协议页面 |
| auth | `pages/auth` | 认证页面 |

**权限配置（permission）**：

```json
{
  "permission": {
    "scope.userLocation": {
      "desc": "用于紧急求助时获取您的位置信息"
    }
  },
  "requiredPrivateInfos": ["getLocation"]
}
```

### 3.3 app.js

应用入口文件，包含云开发初始化和全局数据配置。

**云开发初始化**：

```javascript
wx.cloud.init({
  env: 'YOUR_CLOUD_ENV_ID',  // 云环境 ID
  traceUser: true                    // 开启用户追踪
});
```

**全局数据（globalData）**：

| 字段 | 类型 | 说明 | 默认值 |
|------|------|------|--------|
| `userInfo` | Object | 用户信息 | `null` |
| `openid` | String | 用户唯一标识 | `null` |
| `fontSize` | String | 字体大小（small/medium/large） | `medium` |
| `version` | String | 应用版本号 | `2.0.2` |

### 3.4 package.json

Node.js 依赖配置：

| 依赖 | 版本 | 说明 |
|------|------|------|
| `crypto-js` | ^4.2.0 | 加密工具库 |
| `echarts` | ^6.0.0 | 图表库 |

**安装命令**：
```bash
npm install
```

## 4. 云函数配置

每个云函数包含独立的配置文件：

### 4.1 云函数目录结构

```
cloudfunctions/
├── login/
│   ├── index.js          # 云函数入口
│   └── package.json      # 依赖配置
├── auth/
├── createOrder/
└── ...
```

### 4.2 云函数 package.json 示例

```json
{
  "name": "login",
  "version": "1.0.0",
  "main": "index.js",
  "dependencies": {
    "wx-server-sdk": "~2.3.0"
  }
}
```

### 4.3 云函数初始化

每个云函数入口文件需初始化云开发：

```javascript
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV  // 使用动态当前环境
});

const db = cloud.database();
```

## 5. 开发环境配置

### 5.1 环境要求

| 软件 | 版本要求 | 说明 |
|------|----------|------|
| 微信开发者工具 | 最新版 | 小程序开发IDE |
| Node.js | >= 14.0.0 | 云函数运行环境 |
| npm | >= 6.0.0 | 包管理工具 |

### 5.2 配置步骤

**步骤 1：安装依赖**
```bash
npm install
```

**步骤 2：配置云开发环境**
1. 打开微信开发者工具
2. 进入云开发控制台
3. 创建云环境（或使用现有环境）
4. 复制环境 ID
5. 修改 `app.js` 中的 `env` 配置

**步骤 3：上传云函数**
1. 在微信开发者工具中右键云函数目录
2. 选择"上传并部署：云端安装依赖"

**步骤 4：配置数据库集合**

需要在云开发控制台创建以下集合：
- `users` - 用户信息
- `orders` - 订单信息
- `products` - 服务产品
- `emergencies` - 紧急事件
- `notices` - 通知公告
- `contents` - 内容管理
- `admins` - 管理员信息

## 6. 生产环境部署

### 6.1 构建配置

确保以下配置为生产模式：

```json
{
  "setting": {
    "minified": true,
    "minifyWXML": true,
    "minifyWXSS": true,
    "uploadWithSourceMap": false  // 生产环境可关闭
  }
}
```

### 6.2 上传代码

1. 打开微信开发者工具
2. 点击"上传"按钮
3. 填写版本号和项目备注
4. 确认上传

### 6.3 审核发布

1. 登录微信公众平台
2. 进入小程序管理后台
3. 提交审核
4. 审核通过后发布

## 7. 配置检查清单

- [ ] `project.config.json` 中 `appid` 正确配置
- [ ] `app.js` 中云环境 `env` 配置正确
- [ ] 所有云函数已上传并部署
- [ ] 数据库集合已创建
- [ ] 权限配置已完成
- [ ] 基础库版本 `libVersion` 符合要求

## 8. 常见问题

### Q1：云函数调用失败

**原因**：云环境配置错误或云函数未上传

**解决方案**：
1. 检查 `app.js` 中的 `env` 是否正确
2. 确认云函数已上传并部署成功
3. 检查云开发控制台中的环境状态

### Q2：页面路由报错

**原因**：`app.json` 中页面路径配置错误

**解决方案**：
1. 检查页面路径是否正确
2. 确认文件确实存在于指定路径
3. 检查分包配置是否正确

### Q3：TabBar 不显示

**原因**：自定义 TabBar 配置错误

**解决方案**：
1. 确认 `app.json` 中 `custom: true`
2. 检查 `custom-tab-bar` 目录是否存在
3. 确认 TabBar 组件正确实现

## 9. 版本历史

| 版本 | 日期 | 说明 |
|------|------|------|
| 2.0.2 | 当前 | 优化用户体验，修复已知问题 |

---

*文档生成日期：2026年6月10日*