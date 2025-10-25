const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件配置
app.use(cors());
app.use(bodyParser.json());

// 数据存储文件路径
const leaderboardFile = path.join(__dirname, 'leaderboard.json');

// 确保leaderboard.json存在
if (!fs.existsSync(leaderboardFile)) {
    fs.writeFileSync(leaderboardFile, JSON.stringify({}));
}

// 读取排行榜数据，支持模式和难度筛选
function readLeaderboard() {
    try {
        const data = fs.readFileSync(leaderboardFile, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('读取排行榜数据失败:', error);
        return {};
    }
}

// 保存排行榜数据
function saveLeaderboard(data) {
    try {
        // 确保目录存在
        const dir = path.dirname(leaderboardFile);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        fs.writeFileSync(leaderboardFile, JSON.stringify(data, null, 2));
        return true;
    } catch (error) {
        console.error('保存排行榜数据失败:', error);
        return false;
    }
}

// API端点：获取排行榜数据，支持模式和难度筛选
app.get('/api/leaderboard', (req, res) => {
    try {
        const { mode = 'classic', difficulty = 'normal', limit = 10 } = req.query;
        const leaderboard = readLeaderboard();
        
        // 获取指定模式和难度的排行榜
        const key = `${mode}-${difficulty}`;
        const scores = (leaderboard[key] || []).slice(0, parseInt(limit));
        
        res.json({
            success: true,
            data: scores
        });
    } catch (error) {
        console.error('获取排行榜数据失败:', error);
        res.status(500).json({
            success: false,
            message: '获取排行榜数据失败'
        });
    }
});

// API端点：添加新分数
app.post('/api/leaderboard', (req, res) => {
    const { score, lines, level, mode = 'classic', difficulty = 'normal', player = 'Anonymous' } = req.body;
    
    if (!score || !lines || !level) {
        return res.status(400).json({
            success: false,
            message: '缺少必要的分数信息'
        });
    }
    
    const leaderboard = readLeaderboard();
    const key = `${mode}-${difficulty}`;
    
    // 初始化该模式和难度的排行榜（如果不存在）
    if (!leaderboard[key]) {
        leaderboard[key] = [];
    }
    
    // 创建新分数记录
    const newEntry = {
        player,
        score: parseInt(score),
        lines: parseInt(lines),
        level: parseInt(level),
        mode,
        difficulty,
        date: new Date().toISOString(),
        timestamp: Date.now()
    };
    
    // 添加新记录并排序
    leaderboard[key].push(newEntry);
    leaderboard[key].sort((a, b) => b.score - a.score);
    
    // 只保留前100条记录
    if (leaderboard[key].length > 100) {
        leaderboard[key] = leaderboard[key].slice(0, 100);
    }
    
    // 保存更新后的排行榜
    if (saveLeaderboard(leaderboard)) {
        // 获取新记录的排名
        const rank = leaderboard[key].findIndex(entry => entry.timestamp === newEntry.timestamp) + 1;
        
        res.json({
            success: true,
            message: '分数提交成功',
            rank,
            isNewHighScore: rank <= 10 // 如果排名在前10，则认为是新的高分
        });
    } else {
        res.status(500).json({
            success: false,
            message: '服务器错误，分数提交失败'
        });
    }
});

// 静态文件服务
app.use(express.static(__dirname));

// 处理所有其他请求，返回index.html（支持SPA）
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// 启动服务器
app.listen(PORT, () => {
    console.log(`服务器运行在 http://localhost:${PORT}`);
    console.log('API端点:');
    console.log(`- GET  /api/leaderboard - 获取排行榜数据`);
    console.log(`- POST /api/leaderboard - 提交新分数`);
});