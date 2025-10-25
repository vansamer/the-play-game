# 俄罗斯方块游戏部署指南

## 项目概述

这个俄罗斯方块游戏现在已经集成了多人排行榜功能，可以通过以下方式部署到互联网上供所有玩家访问。

## 部署方式

### 方法一：静态网站托管（推荐）

最简单的部署方式是使用GitHub Pages、Netlify、Vercel等静态网站托管服务：

1. **准备文件**：
   - 确保所有HTML、CSS、JavaScript文件都已准备好
   - 游戏已使用模拟数据模式实现多人排行榜功能

2. **部署步骤**（以GitHub Pages为例）：
   - 创建GitHub仓库并上传所有文件
   - 在仓库设置中启用GitHub Pages
   - 选择主分支作为发布源
   - 等待部署完成，获取访问URL

3. **部署步骤**（以Netlify为例）：
   - 访问 [Netlify](https://app.netlify.com/)
   - 点击"New site from Git"
   - 连接到GitHub仓库
   - 按照提示完成部署

### 方法二：使用Node.js后端服务部署

如果需要真实的服务器端排行榜数据存储，可以使用Node.js：

1. **安装Node.js**：
   - 访问 [Node.js官网](https://nodejs.org/)
   - 下载并安装最新版本

2. **安装依赖**：
   ```bash
   npm install
   ```

3. **启动服务器**：
   ```bash
   node server.js
   ```

4. **部署到云服务器**：
   - 购买VPS或云服务器（如AWS、阿里云、腾讯云等）
   - 安装Node.js环境
   - 上传项目文件
   - 使用PM2或其他进程管理工具保持服务运行：
     ```bash
     npm install -g pm2
     pm2 start server.js --name "tetris-game"
     ```

5. **配置域名**（可选）：
   - 将域名指向服务器IP
   - 配置Nginx作为反向代理（推荐）：
     ```nginx
     server {
         listen 80;
         server_name yourdomain.com;

         location / {
             proxy_pass http://localhost:3000;
             proxy_http_version 1.1;
             proxy_set_header Upgrade $http_upgrade;
             proxy_set_header Connection 'upgrade';
             proxy_set_header Host $host;
             proxy_cache_bypass $http_upgrade;
         }
     }
     ```

## 排行榜系统说明

### 模拟数据模式

当前游戏默认使用前端模拟数据实现多人排行榜功能，特点包括：

- 预生成的模拟玩家数据
- 支持多种游戏模式和难度的排行榜
- 本地存储用户的游戏记录
- 模拟网络延迟，提供真实的用户体验

### 真实服务器模式

server.js文件已包含完整的后端API实现：

- RESTful API接口
- 排行榜数据持久化存储
- 支持按模式和难度筛选
- CORS支持，允许跨域访问

要启用真实服务器模式，需要修改leaderboard.js中的配置：

```javascript
// 在Leaderboard类构造函数中修改
this.useMockData = false; // 设置为false以使用真实服务器
```

## 游戏特色功能

1. **多人排行榜**：
   - 支持按游戏模式和难度筛选
   - 前三名有特殊样式和标记
   - 实时显示玩家排名

2. **玩家名称输入**：
   - 游戏结束后可输入名称保存成绩
   - 支持查看自己的历史最佳记录

3. **响应式设计**：
   - 适配桌面和移动设备
   - 支持触摸屏操作

4. **离线支持**：
   - PWA配置，可添加到主屏幕
   - 本地存储游戏进度和设置

## 故障排除

1. **排行榜不显示数据**：
   - 检查浏览器控制台是否有错误
   - 确认网络连接正常
   - 清除浏览器缓存后重试

2. **无法保存分数**：
   - 检查localStorage权限
   - 确保浏览器支持现代JavaScript特性

3. **部署后访问问题**：
   - 检查防火墙设置，确保端口开放
   - 确认域名解析正确
   - 查看服务器日志了解详细错误

## 维护与更新

1. **数据备份**：
   - 定期备份排行榜数据文件
   - 对于云部署，配置自动备份策略

2. **性能优化**：
   - 定期清理过期数据
   - 监控服务器资源使用情况

3. **安全注意事项**：
   - 部署时移除调试信息
   - 考虑添加速率限制防止滥用
   - 定期更新依赖包以修复安全漏洞