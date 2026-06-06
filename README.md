# DeepSeek 缓存命中率百分比

[![Greasy Fork](https://img.shields.io/badge/Greasy%20Fork-安装脚本-green)](https://greasyfork.org/zh-CN/scripts/581420-deepseek%E7%BC%93%E5%AD%98%E5%91%BD%E4%B8%AD%E7%8E%87%E7%99%BE%E5%88%86%E6%AF%94)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

在 [DeepSeek 开放平台用量页面](https://platform.deepseek.com/usage) 的 Tokens 图表 tooltip 中，为「输入（命中缓存）」和「输入（未命中缓存）」自动追加缓存命中率百分比，帮助你直观了解 token 缓存命中情况。

## ✨ 功能

- 🎯 鼠标悬停在 Tokens 图表上时，自动在 tooltip 中显示命中率百分比
- 🌐 支持中英文界面（自动匹配标签文字）
- 📊 精确到小数点后一位的命中率计算
- 🔄 适配 SPA 页面路由切换，无需手动刷新
- 💡 提供两种使用方式：Tampermonkey 脚本（持久）和 Console 脚本（临时）

### 效果示例

修改前：

```
输入（命中缓存）      39,404,426
输入（未命中缓存）    19,658,163
```

修改后：

```
输入（命中缓存）      39,404,426 (64.8%)
输入（未命中缓存）    19,658,163 (35.2%)
```

## 📦 安装

### 方式一：Greasy Fork 一键安装（推荐）

1. 安装 [Tampermonkey](https://www.tampermonkey.net/) 浏览器扩展
2. 访问 Greasy Fork 页面一键安装：
   👉 **[DeepSeek 缓存命中率百分比](https://greasyfork.org/zh-CN/scripts/581420-deepseek%E7%BC%93%E5%AD%98%E5%91%BD%E4%B8%AD%E7%8E%87%E7%99%BE%E5%88%86%E6%AF%94)**

### 方式二：手动安装

1. 安装 [Tampermonkey](https://www.tampermonkey.net/) 浏览器扩展
2. 打开 Tampermonkey 管理面板 → 新建脚本
3. 将 [`tampermonkey.js`](tampermonkey.js) 的内容粘贴进去 → 保存

### 方式三：Console 临时使用

1. 打开 [DeepSeek 用量页面](https://platform.deepseek.com/usage)
2. 按 `F12` 打开开发者工具 → `Console`
3. 将 [`content.js`](content.js) 的内容粘贴到控制台 → 回车执行
4. 鼠标悬停在 Tokens 图表上即可看到百分比

> ⚠️ Console 方式在页面刷新后失效，如需持久生效请使用 Tampermonkey 方式。

## 🚀 使用方法

安装完成后：

1. 访问 [DeepSeek 开放平台用量页面](https://platform.deepseek.com/usage)
2. 将鼠标悬停在 **Tokens** 图表的任意数据点上
3. 在浮现的 tooltip 中即可看到缓存命中率百分比

无需任何额外操作，脚本会在页面加载后自动生效。

## 📁 文件说明

| 文件 | 说明 |
|------|------|
| [`tampermonkey.js`](tampermonkey.js) | Tampermonkey 用户脚本，安装后持久生效 |
| [`content.js`](content.js) | Console 控制台脚本，粘贴即用，刷新后失效 |

## 🔧 技术原理

- 通过 MutationObserver 监听 DOM 变化，捕获 ECharts tooltip 的出现
- 识别 tooltip 中的中英文标签（"输入（命中缓存）" / "Input (Cache hit)" 等）
- 计算 `命中数 / (命中数 + 未命中数)` 得到缓存命中率
- 直接将百分比追加到对应数值后
- 支持 SPA 路由切换自动重新初始化

## 📝 许可

MIT License

## 👤 作者

- **aqiongbei** — <aqiongbei@gmail.com>
- 📖 [飞书文档](https://my.feishu.cn/wiki/WX2HwZyNHilTWMkP7l1c3VVenih)
- 🐛 [问题反馈](https://github.com/aqiongbei/deepseek-cache-percent/issues)
