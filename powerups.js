// 特殊砖块道具系统 - 优化版：性能提升和代码结构改进
const SpecialBlocks = {
    // 缓存DOM元素引用
    gameCanvas: null,
    
    // 特殊砖块类型定义 - 使用Object.freeze防止意外修改
    types: Object.freeze({
        // 炸弹砖块 - 清除随机一行
        bomb: {
            name: '炸弹砖块',
            description: '消除时清除随机一行',
            color: '#FF5722',
            rarity: 0.2,
            identifier: 'BOMB',
            trigger: function(game, row, col) {
                const randomRow = Math.floor(Math.random() * game.ROWS);
                
                // 播放炸弹音效
                if (game.audioManager) {
                    game.audioManager.playPowerup('bomb');
                }
                
                // 性能优化：避免使用Array.fill
                const emptyRow = new Array(game.COLS);
                for (let i = 0; i < game.COLS; i++) {
                    emptyRow[i] = 0;
                }
                game.board[randomRow] = emptyRow;
                
                // 修复：处理砖块下落逻辑
                for (let r = randomRow - 1; r >= 0; r--) {
                    for (let c = 0; c < game.COLS; c++) {
                        if (game.board[r][c] !== 0) {
                            game.board[r + 1][c] = game.board[r][c];
                            game.board[r][c] = 0;
                        }
                    }
                }
                
                game.increaseScore(50);
                SpecialBlocks.showEffect('炸弹砖块爆炸！清除了一行！', game);
            }
        },
        
        // 得分砖块 - 获得额外得分
        scoreBoost: {
            name: '得分砖块',
            description: '消除时获得额外分数',
            color: '#FFC107',
            rarity: 0.3,
            identifier: 'SCORE',
            trigger: function(game, row, col) {
                // 播放得分砖块音效
                if (game.audioManager) {
                    game.audioManager.playPowerup('scoreBoost');
                }
                
                const scoreBonus = Math.floor(Math.random() * 400) + 100; // 100-500分
                game.increaseScore(scoreBonus);
                SpecialBlocks.showEffect(`得分砖块！获得${scoreBonus}分！`, game);
            }
        },
        
        // 生命砖块 - 获得额外生命（稀有度降低）
        extraLife: {
            name: '生命砖块',
            description: '消除时获得复活机会',
            color: '#9C27B0',
            rarity: 0.02, // 降低稀有度，从0.05降至0.02，更难获得
            identifier: 'LIFE',
            trigger: function(game, row, col) {
                // 播放额外生命音效
                if (game.audioManager) {
                    game.audioManager.playPowerup('extraLife');
                }
                
                game.hasExtraLife = true;
                game.increaseScore(150); // 提高分数奖励，与稀有度相匹配
                SpecialBlocks.showExtraLifeIndicator(game);
                SpecialBlocks.showEffect('生命砖块！获得额外生命！', game);
            }
        },
        
        // 减速砖块 - 减慢游戏速度
        slow: {
            name: '减速砖块',
            description: '消除时减慢游戏速度',
            color: '#2196F3',
            rarity: 0.15,
            identifier: 'SLOW',
            trigger: function(game, row, col) {
                if (game.slowEffectActive) return; // 避免叠加效果
                
                // 播放减速砖块音效
                if (game.audioManager) {
                    game.audioManager.playPowerup('slow');
                }
                
                game.slowEffectActive = true;
                const originalSpeed = game.speed;
                game.speed *= 2;
                
                // 性能优化：使用缓存的Canvas引用
                const canvas = SpecialBlocks.getGameCanvas();
                canvas.style.filter = 'brightness(0.8) hue-rotate(180deg)';
                
                // 性能优化：使用箭头函数减少闭包开销
                setTimeout(() => {
                    game.speed = originalSpeed;
                    canvas.style.filter = '';
                    game.slowEffectActive = false;
                    SpecialBlocks.showEffect('减速效果结束', game);
                }, 10000);
                
                game.increaseScore(30);
                SpecialBlocks.showEffect('减速砖块！游戏速度减慢！', game);
            }
        },
        
        // 清屏砖块 - 清除周围砖块
        clear: {
            name: '清屏砖块',
            description: '消除时清除周围砖块',
            color: '#4CAF50',
            rarity: 0.1,
            identifier: 'CLEAR',
            trigger: function(game, row, col) {
                // 播放清屏砖块音效
                if (game.audioManager) {
                    game.audioManager.playPowerup('default');
                }
                
                // 清除周围3x3区域的砖块 - 优化循环结构
                let clearedBlocks = 0;
                const minRow = Math.max(0, row - 1);
                const maxRow = Math.min(game.ROWS - 1, row + 1);
                const minCol = Math.max(0, col - 1);
                const maxCol = Math.min(game.COLS - 1, col + 1);
                
                for (let r = minRow; r <= maxRow; r++) {
                    const boardRow = game.board[r];
                    for (let c = minCol; c <= maxCol; c++) {
                        if (boardRow[c] !== 0) {
                            boardRow[c] = 0;
                            clearedBlocks++;
                        }
                    }
                }
                
                // 修复：处理砖块下落逻辑
                for (let c = 0; c < game.COLS; c++) {
                    for (let r = game.ROWS - 1; r > 0; r--) {
                        if (game.board[r][c] === 0) {
                            // 查找当前列上方最近的非空砖块
                            for (let upR = r - 1; upR >= 0; upR--) {
                                if (game.board[upR][c] !== 0) {
                                    game.board[r][c] = game.board[upR][c];
                                    game.board[upR][c] = 0;
                                    break;
                                }
                            }
                        }
                    }
                }
                
                game.increaseScore(clearedBlocks * 20);
                SpecialBlocks.showEffect(`清屏砖块！清除了${clearedBlocks}个砖块！`, game);
                
                // 添加清除动画效果
                SpecialBlocks.showClearAnimation(game, row, col);
            }
        },
        
        // 变色砖块 - 增强效果，使周围砖块变为同一种颜色并短暂提供额外分数
        colorSwap: {
            name: '连击砖块',
            description: '消除时将周围砖块变为同色并在短时间内提供连击加成',
            color: '#607D8B',
            rarity: 0.1,
            identifier: 'COLOR',
            trigger: function(game, row, col) {
                // 播放连击砖块音效
                if (game.audioManager) {
                    game.audioManager.playPowerup('default');
                }
                
                // 直接使用颜色数组，避免this上下文问题
                const colors = ['#00FFFF', '#0000FF', '#FF7F00', '#FFFF00', '#00FF00', '#800080', '#FF0000'];
                const newColor = colors[Math.floor(Math.random() * colors.length)];
                
                // 创建连击属性标记
                const comboEffect = {
                    type: 'combo',
                    color: newColor,
                    multiplier: 2, // 连击分数倍数
                    duration: 5000 // 持续5秒
                };
                
                // 改变周围5x5区域的砖块颜色并添加连击属性 - 优化循环边界
                let changedBlocks = 0;
                const minRow = Math.max(0, row - 2);
                const maxRow = Math.min(game.ROWS - 1, row + 2);
                const minCol = Math.max(0, col - 2);
                const maxCol = Math.min(game.COLS - 1, col + 2);
                
                // 启动连击效果
                game.comboActive = true;
                game.comboMultiplier = comboEffect.multiplier;
                
                // 保存原始增加分数函数
                const originalIncreaseScore = game.increaseScore;
                
                // 重写增加分数函数，应用连击倍数
                game.increaseScore = function(points) {
                    originalIncreaseScore.call(this, points * (this.comboActive ? this.comboMultiplier : 1));
                };
                
                // 设置连击效果结束定时器
                setTimeout(() => {
                    game.comboActive = false;
                    game.increaseScore = originalIncreaseScore;
                    SpecialBlocks.showEffect('连击效果结束', game);
                }, comboEffect.duration);
                
                // 改变砖块颜色
                for (let r = minRow; r <= maxRow; r++) {
                    const boardRow = game.board[r];
                    for (let c = minCol; c <= maxCol; c++) {
                        if (boardRow[c] !== 0) {
                            // 将砖块变为同一种颜色，更容易形成完整行
                            boardRow[c] = comboEffect.color;
                            changedBlocks++;
                        }
                    }
                }
                
                game.increaseScore(30); // 基础奖励
                SpecialBlocks.showEffect(`连击砖块！${changedBlocks}个砖块变为同色，5秒内消除获得2倍分数！`, game);
            }
        },
        
        // 地震砖块 - 随机打乱游戏板上的砖块位置
        earthquake: {
            name: '地震砖块',
            description: '消除时随机打乱游戏板上的砖块',
            color: '#8D6E63',
            rarity: 0.08,
            identifier: 'EARTHQUAKE',
            trigger: function(game, row, col) {
                // 播放地震砖块音效
                if (game.audioManager) {
                    game.audioManager.playPowerup('default');
                }
                
                // 保存游戏板上的所有非空砖块位置和值 - 优化：减少临时对象创建
                const filledPositions = [];
                let filledCount = 0;
                
                for (let r = 0; r < game.ROWS; r++) {
                    const boardRow = game.board[r];
                    for (let c = 0; c < game.COLS; c++) {
                        if (boardRow[c] !== 0) {
                            filledPositions[filledCount++] = {
                                row: r,
                                col: c,
                                value: boardRow[c]
                            };
                        }
                    }
                }
                
                if (filledCount < 2) {
                    SpecialBlocks.showEffect('游戏板上砖块太少，地震无效！', game);
                    return;
                }
                
                // 随机打乱砖块位置 - 优化：减少数组操作
                const shuffleCount = Math.min(filledCount, Math.floor(filledCount * 0.6));
                
                // 添加视觉效果 - 屏幕震动
                const canvas = SpecialBlocks.getGameCanvas();
                canvas.style.transition = 'transform 0.1s';
                
                // 震动动画
                let shakes = 0;
                const shakeInterval = setInterval(() => {
                    const offset = Math.sin(shakes * Math.PI / 2) * 5;
                    canvas.style.transform = `translateX(${offset}px)`;
                    shakes++;
                    if (shakes > 10) {
                        clearInterval(shakeInterval);
                        canvas.style.transform = '';
                        
                        // 震动结束后应用砖块位置变化
                        SpecialBlocks.applyShuffledBlocks(game, filledPositions, shuffleCount);
                    }
                }, 50);
                
                game.increaseScore(80);
                SpecialBlocks.showEffect('地震砖块！砖块位置被打乱！', game);
            }
        }
    }),
    
    // 性能优化：获取游戏画布，缓存DOM引用
    getGameCanvas: function() {
        if (!this.gameCanvas) {
            this.gameCanvas = document.getElementById('game-canvas');
        }
        return this.gameCanvas;
    },
    
    // 生成特殊砖块数据 - 优化：缓存类型键数组
    generateSpecialBlock: function() {
        // 性能优化：懒加载类型键数组
        if (!this._blockTypesCache) {
            this._blockTypesCache = Object.keys(this.types);
        }
        
        const blockTypes = this._blockTypesCache;
        const randomValue = Math.random();
        let cumulativeRarity = 0;
        
        for (const type of blockTypes) {
            cumulativeRarity += this.types[type].rarity;
            if (randomValue < cumulativeRarity) {
                const blockData = this.types[type];
                return {
                    color: blockData.color,
                    identifier: blockData.identifier,
                    type: type
                };
            }
        }
        
        // 默认不生成特殊砖块
        return null;
    },
    
    // 应用打乱后的砖块位置 - 移动到主对象上，避免重复定义
    applyShuffledBlocks: function(game, filledPositions, shuffleCount) {
        // 打乱部分砖块的顺序
        const positionsToShuffle = filledPositions.slice(0, shuffleCount);
                
        // 性能优化：随机打乱值的顺序 - 避免使用数组解构和额外的数组操作
        const values = new Array(shuffleCount);
        for (let i = 0; i < shuffleCount; i++) {
            values[i] = positionsToShuffle[i].value;
        }
        
        // 优化：Fisher-Yates 洗牌算法
        for (let i = values.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            // 避免使用解构赋值
            const temp = values[i];
            values[i] = values[j];
            values[j] = temp;
        }
        
        // 先清除这些位置的砖块
        for (let i = 0; i < positionsToShuffle.length; i++) {
            const pos = positionsToShuffle[i];
            game.board[pos.row][pos.col] = 0;
        }
        
        // 然后重新放置打乱后的砖块
        for (let i = 0; i < positionsToShuffle.length; i++) {
            const pos = positionsToShuffle[i];
            game.board[pos.row][pos.col] = values[i];
        }
    },
    
    // 显示道具效果消息 - 性能优化：缓存游戏容器和消息样式
    showEffect: function(message, game) {
        // 性能优化：缓存游戏容器引用
        if (!this.gameContainer) {
            this.gameContainer = document.getElementById('game-container') || document.body;
        }
        
        // 优化：避免重复创建消息元素 - 使用消息池概念
        // 如果已有消息元素正在显示，先移除它以避免堆积
        if (this._currentMessage) {
            this.gameContainer.removeChild(this._currentMessage);
        }
        
        // 创建消息元素
        const messageEl = document.createElement('div');
        messageEl.className = 'special-block-message';
        messageEl.textContent = message;
        
        // 优化：使用Object.assign设置样式
        Object.assign(messageEl.style, {
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            color: 'white',
            padding: '15px 25px',
            borderRadius: '10px',
            fontSize: '18px',
            fontWeight: 'bold',
            zIndex: '1000',
            pointerEvents: 'none',
            opacity: '0',
            transition: 'all 0.5s ease'
        });
        
        // 缓存当前消息元素
        this._currentMessage = messageEl;
        
        // 添加到游戏容器
        this.gameContainer.appendChild(messageEl);
        
        // 优化：移除不必要的嵌套setTimeout
        // 显示消息
        setTimeout(() => {
            messageEl.style.opacity = '1';
            messageEl.style.transform = 'translate(-50%, -60%) scale(1.1)';
        }, 10);
        
        // 淡出消息并移除
        setTimeout(() => {
            messageEl.style.opacity = '0';
            messageEl.style.transform = 'translate(-50%, -40%) scale(0.9)';
            
            // 使用微任务队列移除元素
            setTimeout(() => {
                if (this.gameContainer && messageEl.parentNode) {
                    this.gameContainer.removeChild(messageEl);
                    // 清除引用以避免内存泄漏
                    if (this._currentMessage === messageEl) {
                        this._currentMessage = null;
                    }
                }
            }, 500);
        }, 2000);
    },
    
    // 显示清屏动画 - 性能优化：减少重绘
    showClearAnimation: function(game, centerRow, centerCol) {
        const canvas = this.getGameCanvas();
        const ctx = canvas.getContext('2d');
        const blockSize = game.BLOCK_SIZE || game.blockSize;
        
        // 计算中心位置
        const centerX = centerCol * blockSize + blockSize / 2;
        const centerY = centerRow * blockSize + blockSize / 2;
        
        // 绘制爆炸波动画 - 性能优化：降低动画频率
        let radius = 0;
        const maxRadius = blockSize * 3;
        const animationSpeed = 15;
        let lastTimestamp = 0;
        const fpsLimit = 60;
        const frameInterval = 1000 / fpsLimit;
        
        // 优化：使用requestAnimationFrame带时间戳控制帧率
        function animate(timestamp) {
            // 控制帧率
            if (!lastTimestamp || timestamp - lastTimestamp >= frameInterval) {
                lastTimestamp = timestamp;
                
                // 清除前一帧的绘制
                game.draw();
                
                // 绘制新的爆炸波
                ctx.save();
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
                ctx.lineWidth = 5;
                ctx.beginPath();
                ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
                
                radius += 5;
            }
            
            if (radius < maxRadius) {
                requestAnimationFrame(animate);
            } else {
                // 动画结束，清除画布上的额外绘制
                game.draw();
            }
        }
        
        // 使用requestAnimationFrame优化性能
        requestAnimationFrame(animate);
    },
    
    // 显示额外生命指示器 - 性能优化：缓存DOM引用
    showExtraLifeIndicator: function(game) {
        // 检查是否已经存在生命指示器
        if (!this.extraLifeIndicator) {
            this.extraLifeIndicator = document.getElementById('extra-life-indicator');
        }
        
        if (this.extraLifeIndicator) return;
        
        // 创建生命指示器
        this.extraLifeIndicator = document.createElement('div');
        this.extraLifeIndicator.id = 'extra-life-indicator';
        
        // 优化：使用Object.assign设置样式
        Object.assign(this.extraLifeIndicator.style, {
            position: 'absolute',
            top: '20px',
            right: '20px',
            backgroundColor: '#9C27B0',
            color: 'white',
            padding: '10px 15px',
            borderRadius: '20px',
            fontWeight: 'bold',
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            boxShadow: '0 2px 10px rgba(0, 0, 0, 0.3)',
            zIndex: '1000'
        });
        
        // 添加心形图标和文本
        const heart = document.createElement('span');
        heart.textContent = '❤️';
        this.extraLifeIndicator.appendChild(heart);
        const text = document.createElement('span');
        text.textContent = '额外生命';
        this.extraLifeIndicator.appendChild(text);
        
        // 添加到游戏容器或body
        if (!this.gameContainer) {
            this.gameContainer = document.getElementById('game-container') || document.body;
        }
        this.gameContainer.appendChild(this.extraLifeIndicator);
    },
    
    // 移除额外生命指示器 - 性能优化：清理缓存引用
    removeExtraLifeIndicator: function() {
        if (this.extraLifeIndicator) {
            // 添加消失动画
            this.extraLifeIndicator.style.transition = 'all 0.5s ease-out';
            this.extraLifeIndicator.style.opacity = '0';
            this.extraLifeIndicator.style.transform = 'translateY(-20px)';
            
            setTimeout(() => {
                if (this.extraLifeIndicator.parentNode) {
                    this.extraLifeIndicator.remove();
                }
                // 清除缓存引用
                this.extraLifeIndicator = null;
            }, 500);
        }
    },
    
    // 清理资源 - 游戏结束时调用
    cleanup: function() {
        // 清除缓存的DOM引用
        if (this._currentMessage && this.gameContainer) {
            this.gameContainer.removeChild(this._currentMessage);
            this._currentMessage = null;
        }
        this.removeExtraLifeIndicator();
        // 不清除gameCanvas引用，以便可能的游戏重新开始
    }

};

// 导出特殊砖块系统
window.SpecialBlocks = SpecialBlocks;