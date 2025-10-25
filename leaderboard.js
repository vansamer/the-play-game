// 排行榜系统 - 多人在线版本（包含模拟数据）
class Leaderboard {
    constructor() {
        this.maxEntries = 10; // 最多显示10条记录
        this.apiBaseUrl = ''; // 自动检测API基础URL
        this.currentMode = 'classic';
        this.currentDifficulty = 'normal';
        this.useMockData = true; // 使用模拟数据
        this.mockData = this.generateMockData(); // 生成模拟数据
    }
    
    // 生成模拟的多人排行榜数据
    generateMockData() {
        const mockData = {
            'classic-normal': [
                { player: '方块大师', score: 89500, lines: 125, level: 18, date: new Date(Date.now() - 2 * 86400000).toISOString() },
                { player: '俄罗斯高手', score: 76200, lines: 108, level: 16, date: new Date(Date.now() - 1 * 86400000).toISOString() },
                { player: 'TetrisKing', score: 68900, lines: 97, level: 14, date: new Date(Date.now() - 12 * 3600000).toISOString() },
                { player: '方块王者', score: 62500, lines: 89, level: 13, date: new Date(Date.now() - 8 * 3600000).toISOString() },
                { player: '游戏爱好者', score: 58300, lines: 83, level: 12, date: new Date(Date.now() - 5 * 3600000).toISOString() },
                { player: '新手练习中', score: 49700, lines: 71, level: 10, date: new Date(Date.now() - 3 * 3600000).toISOString() },
                { player: '休闲玩家', score: 45200, lines: 65, level: 9, date: new Date(Date.now() - 2 * 3600000).toISOString() },
                { player: '方块新手', score: 38600, lines: 55, level: 8, date: new Date(Date.now() - 1 * 3600000).toISOString() },
                { player: 'TetrisFan', score: 34900, lines: 49, level: 7, date: new Date(Date.now() - 30 * 60000).toISOString() },
                { player: '练习模式', score: 29800, lines: 42, level: 6, date: new Date(Date.now() - 15 * 60000).toISOString() }
            ],
            'classic-easy': [
                { player: '简单模式王', score: 125000, lines: 178, level: 22, date: new Date(Date.now() - 1 * 86400000).toISOString() },
                { player: '轻松游戏', score: 108500, lines: 155, level: 20, date: new Date(Date.now() - 12 * 3600000).toISOString() },
                { player: '新手入门', score: 95300, lines: 136, level: 18, date: new Date(Date.now() - 6 * 3600000).toISOString() }
            ],
            'classic-hard': [
                { player: '挑战极限', score: 58200, lines: 83, level: 25, date: new Date(Date.now() - 1 * 86400000).toISOString() },
                { player: 'HardCore', score: 49700, lines: 71, level: 23, date: new Date(Date.now() - 8 * 3600000).toISOString() },
                { player: '困难模式', score: 42300, lines: 60, level: 21, date: new Date(Date.now() - 4 * 3600000).toISOString() }
            ],
            'timed-normal': [
                { player: '速度王者', score: 65400, lines: 93, level: 15, date: new Date(Date.now() - 12 * 3600000).toISOString() },
                { player: '快速方块', score: 58700, lines: 84, level: 14, date: new Date(Date.now() - 8 * 3600000).toISOString() },
                { player: '限时高手', score: 52300, lines: 75, level: 13, date: new Date(Date.now() - 5 * 3600000).toISOString() }
            ],
            'zen-normal': [
                { player: '禅境玩家', score: 98500, lines: 141, level: 19, date: new Date(Date.now() - 24 * 3600000).toISOString() },
                { player: '心如止水', score: 87300, lines: 125, level: 17, date: new Date(Date.now() - 12 * 3600000).toISOString() }
            ]
        };
        return mockData;
    }
    
    // 获取API基础URL（自动检测是否为生产环境）
    getApiUrl() {
        // 如果是在生产环境，使用相对路径；否则使用localhost
        return `${this.apiBaseUrl}/api/leaderboard`;
    }
    
    // 获取排行榜数据（异步）
    async getLeaderboard(mode = 'classic', difficulty = 'normal') {
        try {
            // 使用模拟数据模式
            if (this.useMockData) {
                // 模拟网络延迟
                await new Promise(resolve => setTimeout(resolve, 200));
                
                const key = `${mode}-${difficulty}`;
                const mockData = this.mockData[key] || [];
                
                // 合并模拟数据和本地存储的数据，去重并排序
                const localData = this.getLocalLeaderboard(mode, difficulty);
                const combinedData = [...mockData];
                
                // 添加本地数据（避免重复）
                localData.forEach(localEntry => {
                    const exists = combinedData.some(mockEntry => 
                        mockEntry.player === localEntry.player && 
                        mockEntry.score === localEntry.score
                    );
                    if (!exists && localEntry.player !== '我') {
                        combinedData.push(localEntry);
                    }
                });
                
                // 排序并限制数量
                combinedData.sort((a, b) => b.score - a.score);
                return combinedData.slice(0, this.maxEntries);
            }
            
            // 实际API调用（保留以便未来部署）
            const url = `${this.getApiUrl()}?mode=${mode}&difficulty=${difficulty}&limit=${this.maxEntries}`;
            const response = await fetch(url);
            const data = await response.json();
            
            if (data.success) {
                return data.data;
            } else {
                console.error('获取排行榜失败:', data.message);
                // 降级到本地存储
                return this.getLocalLeaderboard(mode, difficulty);
            }
        } catch (error) {
            console.error('获取排行榜数据失败:', error);
            // 降级到本地存储
            return this.getLocalLeaderboard(mode, difficulty);
        }
    }
    
    // 添加新分数（异步）
    async addScore(score, lines, level, mode = 'classic', difficulty = 'normal', player = '我') {
        try {
            // 使用模拟数据模式
            if (this.useMockData) {
                // 模拟网络延迟
                await new Promise(resolve => setTimeout(resolve, 200));
                
                // 先保存到本地
                const result = this.addLocalScore(score, lines, level, mode, difficulty, player);
                
                // 添加到模拟数据中（为了让新分数立即显示在排行榜中）
                const key = `${mode}-${difficulty}`;
                if (!this.mockData[key]) {
                    this.mockData[key] = [];
                }
                
                const newEntry = {
                    player: player,
                    score: score,
                    lines: lines,
                    level: level,
                    date: new Date().toISOString()
                };
                
                // 检查是否已存在相同分数的条目
                const existingIndex = this.mockData[key].findIndex(entry => 
                    entry.player === player && entry.score === score
                );
                
                if (existingIndex >= 0) {
                    this.mockData[key][existingIndex] = newEntry;
                } else {
                    this.mockData[key].push(newEntry);
                }
                
                // 排序并限制数量
                this.mockData[key].sort((a, b) => b.score - a.score);
                
                // 返回结果，包含排名信息
                const rank = this.mockData[key].findIndex(entry => 
                    entry.player === player && entry.score === score
                ) + 1;
                
                return {
                    success: true,
                    isNewHighScore: rank <= 10, // 前10名算高分
                    rank: rank
                };
            }
            
            // 实际API调用（保留以便未来部署）
            const response = await fetch(this.getApiUrl(), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    score,
                    lines,
                    level,
                    mode,
                    difficulty,
                    player
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                return {
                    success: true,
                    isNewHighScore: data.isNewHighScore,
                    rank: data.rank
                };
            } else {
                console.error('提交分数失败:', data.message);
                // 降级到本地存储
                return this.addLocalScore(score, lines, level, mode, difficulty, player);
            }
        } catch (error) {
            console.error('提交分数失败:', error);
            // 降级到本地存储
            return this.addLocalScore(score, lines, level, mode, difficulty, player);
        }
    }
    
    // 格式化日期显示
    formatDate(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        
        // 如果是今天，只显示时间
        if (diffDays === 0) {
            const hours = date.getHours().toString().padStart(2, '0');
            const minutes = date.getMinutes().toString().padStart(2, '0');
            return `今天 ${hours}:${minutes}`;
        } 
        // 如果是昨天
        else if (diffDays === 1) {
            const hours = date.getHours().toString().padStart(2, '0');
            const minutes = date.getMinutes().toString().padStart(2, '0');
            return `昨天 ${hours}:${minutes}`;
        }
        // 如果是今年，显示月日和时间
        else if (date.getFullYear() === now.getFullYear()) {
            const month = (date.getMonth() + 1).toString().padStart(2, '0');
            const day = date.getDate().toString().padStart(2, '0');
            const hours = date.getHours().toString().padStart(2, '0');
            const minutes = date.getMinutes().toString().padStart(2, '0');
            return `${month}/${day} ${hours}:${minutes}`;
        }
        // 其他情况显示完整日期
        else {
            const year = date.getFullYear();
            const month = (date.getMonth() + 1).toString().padStart(2, '0');
            const day = date.getDate().toString().padStart(2, '0');
            return `${year}/${month}/${day}`;
        }
    }
    
    // 获取格式化的排行榜HTML（异步）
    async getFormattedLeaderboardHTML(mode = 'classic', difficulty = 'normal') {
        this.currentMode = mode;
        this.currentDifficulty = difficulty;
        
        const leaderboard = await this.getLeaderboard(mode, difficulty);
        
        if (leaderboard.length === 0) {
            return '<p class="no-scores">暂无记录，快来挑战吧！</p>';
        }
        
        let html = '<table class="leaderboard-table">';
        html += '<tr><th>排名</th><th>玩家</th><th>得分</th><th>行数</th><th>等级</th><th>日期</th></tr>';
        
        leaderboard.forEach((entry, index) => {
            // 截断过长的玩家名
            const playerName = entry.player.length > 10 ? entry.player.substring(0, 10) + '...' : entry.player;
            
            html += `
                <tr class="leaderboard-row ${index === 0 ? 'first-place' : index === 1 ? 'second-place' : index === 2 ? 'third-place' : ''}">
                    <td class="rank">${index + 1}</td>
                    <td class="player">${playerName}</td>
                    <td class="score">${entry.score}</td>
                    <td class="lines">${entry.lines}</td>
                    <td class="level">${entry.level}</td>
                    <td class="date">${this.formatDate(entry.date)}</td>
                </tr>
            `;
        });
        
        html += '</table>';
        return html;
    }
    
    // 获取模式显示名称
    getModeDisplayName(mode) {
        const modeNames = {
            classic: '经典',
            timed: '限时',
            zen: '禅',
            puzzle: '解谜'
        };
        return modeNames[mode] || mode;
    }
    
    // 获取难度显示名称
    getDifficultyDisplayName(difficulty) {
        const difficultyNames = {
            easy: '简单',
            normal: '普通',
            hard: '困难'
        };
        return difficultyNames[difficulty] || difficulty;
    }
    
    // 本地存储降级方案 - 支持按模式和难度获取
    getLocalLeaderboard(mode = 'classic', difficulty = 'normal') {
        const storageKey = `tetris_leaderboard_${mode}_${difficulty}`;
        try {
            const data = localStorage.getItem(storageKey);
            return data ? JSON.parse(data) : [];
        } catch (error) {
            console.error('获取本地排行榜失败:', error);
            return [];
        }
    }
    
    // 本地存储添加分数 - 支持按模式和难度保存
    addLocalScore(score, lines, level, mode = 'classic', difficulty = 'normal', player = '我') {
        const storageKey = `tetris_leaderboard_${mode}_${difficulty}`;
        try {
            const leaderboard = this.getLocalLeaderboard(mode, difficulty);
            const newEntry = {
                player: player,
                score: score,
                lines: lines,
                level: level,
                date: new Date().toISOString()
            };
            
            // 检查是否已存在相同的条目
            const existingIndex = leaderboard.findIndex(entry => 
                entry.player === player && 
                entry.score === score && 
                entry.date === newEntry.date
            );
            
            if (existingIndex >= 0) {
                // 更新现有条目
                leaderboard[existingIndex] = newEntry;
            } else {
                // 添加新条目
                leaderboard.push(newEntry);
            }
            
            // 排序
            leaderboard.sort((a, b) => b.score - a.score);
            
            // 限制数量
            if (leaderboard.length > 50) { // 本地可以存储更多数据
                leaderboard.splice(50);
            }
            
            localStorage.setItem(storageKey, JSON.stringify(leaderboard));
            
            // 计算排名
            const rank = leaderboard.findIndex(entry => 
                entry.player === player && 
                entry.score === score && 
                entry.date === newEntry.date
            ) + 1;
            
            // 判断是否为新高分（前10名）
            const isNewHighScore = rank <= 10;
            
            return {
                success: true,
                isNewHighScore: isNewHighScore,
                rank: rank
            };
        } catch (error) {
            console.error('保存本地分数失败:', error);
            return {
                success: false,
                isNewHighScore: false,
                rank: -1
            };
        }
    }
}

// 安全导出排行榜类 - 避免重复定义
if (!window.Leaderboard) {
    window.Leaderboard = Leaderboard;
} else {
    // 如果已存在，使用现有的定义
    console.warn('Leaderboard类已存在，使用现有定义');
}