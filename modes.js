// 游戏模式管理
const GameModes = {
    // 经典模式
    classic: {
        name: '经典模式',
        init: function(game) {
            game.resetGame();
            document.getElementById('timer-display').classList.add('hidden');
            // 经典模式使用标准游戏规则
        },
        update: function(game) {
            // 经典模式不需要特殊更新
        },
        onLineClear: function(game, linesCleared) {
            // 标准得分
        }
    },
    
    // 限时模式
    timed: {
        name: '限时模式',
        init: function(game) {
            game.resetGame();
            this.timeLeft = 60; // 60秒
            this.updateTimerDisplay();
            document.getElementById('timer-display').classList.remove('hidden');
            
            // 启动计时器
            this.timerId = setInterval(() => {
                this.timeLeft--;
                this.updateTimerDisplay();
                
                if (this.timeLeft <= 0) {
                    clearInterval(this.timerId);
                    game.gameOver = true;
                    game.onGameOver();
                }
            }, 1000);
        },
        updateTimerDisplay: function() {
            document.getElementById('timer').textContent = this.timeLeft;
        },
        update: function(game) {
            // 限时模式的特殊逻辑
        },
        onLineClear: function(game, linesCleared) {
            // 清除行会获得额外时间奖励
            const timeBonus = linesCleared * 2; // 每行加2秒
            this.timeLeft += timeBonus;
            this.updateTimerDisplay();
            game.increaseScore(timeBonus * 10); // 时间奖励得分
        },
        cleanup: function() {
            if (this.timerId) {
                clearInterval(this.timerId);
            }
        }
    },
    
    // 禅模式
    zen: {
        name: '禅模式',
        init: function(game) {
            game.resetGame();
            document.getElementById('timer-display').classList.add('hidden');
            
            // 禅模式没有游戏结束，方块不会堆叠到顶部
            this.zenBoard = Array(game.ROWS).fill().map(() => Array(game.COLS).fill(0));
            game.gameOver = false;
        },
        update: function(game) {
            // 禅模式特殊逻辑：方块堆积到顶部时会从底部清除
            const topRow = game.board[0];
            if (topRow.some(cell => cell !== 0)) {
                // 移除顶部行，在底部添加新的空行
                game.board.shift();
                game.board.push(Array(game.COLS).fill(0));
            }
        },
        onLineClear: function(game, linesCleared) {
            // 禅模式得分倍率更高
            game.increaseScore(Tetromino.calculateScore(linesCleared, game.level) * 1.5);
        }
    },
    
    // 解谜模式
    puzzle: {
        name: '解谜模式',
        init: function(game) {
            game.resetGame();
            document.getElementById('timer-display').classList.add('hidden');
            
            // 生成解谜模式的初始布局
            this.generatePuzzleLayout(game);
            this.movesLeft = 10; // 限制移动次数
            this.updateMovesDisplay();
        },
        generatePuzzleLayout: function(game) {
            // 清空游戏板
            game.board = game.createEmptyBoard();
            
            // 在底部生成一些随机障碍物
            const obstacleRows = 5;
            for (let row = game.ROWS - obstacleRows; row < game.ROWS; row++) {
                for (let col = 0; col < game.COLS; col++) {
                    // 随机生成障碍物，确保不会完全阻塞
                    if (Math.random() < 0.3 && !this.wouldBlockColumn(game, row, col)) {
                        game.board[row][col] = '#888888'; // 灰色障碍物
                    }
                }
            }
        },
        wouldBlockColumn: function(game, row, col) {
            // 检查在这个位置放置障碍物是否会完全阻塞一列
            for (let r = row; r < game.ROWS; r++) {
                if (game.board[r][col] === 0) {
                    return false;
                }
            }
            return true;
        },
        updateMovesDisplay: function() {
            // 创建或更新移动次数显示
            let movesElement = document.getElementById('moves-left');
            if (!movesElement) {
                movesElement = document.createElement('div');
                movesElement.id = 'moves-left';
                movesElement.className = 'score-item';
                const scoreSection = document.querySelector('.score-section');
                scoreSection.appendChild(movesElement);
            }
            movesElement.innerHTML = '<h3>剩余移动</h3><p>' + this.movesLeft + '</p>';
        },
        update: function(game) {
            // 解谜模式特殊逻辑
        },
        onLineClear: function(game, linesCleared) {
            // 解谜模式清除行会增加移动次数
            this.movesLeft += linesCleared;
            this.updateMovesDisplay();
            game.increaseScore(Tetromino.calculateScore(linesCleared, game.level) * 2);
        },
        onPieceLock: function(game) {
            // 每次锁定方块减少移动次数
            this.movesLeft--;
            this.updateMovesDisplay();
            
            if (this.movesLeft <= 0) {
                // 移动次数用完，检查是否所有障碍物都被清除
                const hasObstacles = game.board.some(row => 
                    row.some(cell => cell === '#888888')
                );
                
                if (!hasObstacles) {
                    // 解谜成功
                    game.increaseScore(1000);
                    game.gameOver = true;
                    // 自定义游戏结束消息
                    const finalScore = document.getElementById('final-score');
                    const originalScore = finalScore.textContent;
                    finalScore.innerHTML = originalScore + '<br><span style="color: green;">解谜成功！</span>';
                    game.onGameOver();
                } else {
                    // 解谜失败
                    game.gameOver = true;
                    game.onGameOver();
                }
            }
        },
        cleanup: function() {
            const movesElement = document.getElementById('moves-left');
            if (movesElement) {
                movesElement.remove();
            }
        }
    }
};

// 导出游戏模式
window.GameModes = GameModes;

// 游戏模式管理器
class GameModeManager {
    constructor(game) {
        this.game = game;
        this.currentMode = null;
        this.lastLines = 0; // 初始化lastLines以正确跟踪消除的行数
    }
    
    // 设置游戏模式
    setMode(modeName) {
        // 清理之前的模式
        if (this.currentMode && GameModes[this.currentMode].cleanup) {
            GameModes[this.currentMode].cleanup();
        }
        
        this.currentMode = modeName;
        const mode = GameModes[modeName];
        
        if (mode) {
            // 保存原始方法引用
            this.saveOriginalMethods();
            
            // 应用模式特定的方法覆盖
            this.applyModeOverrides(mode);
            
            // 初始化模式
            mode.init(this.game);
            
            // 重置lastLines
            this.lastLines = this.game.lines;
        }
    }
    
    // 保存原始游戏方法
    saveOriginalMethods() {
        if (!this.originalMethods) {
            this.originalMethods = {
                onLineClear: this.game.constructor.prototype.lockPiece,
                update: this.game.constructor.prototype.gameLoop
            };
        }
    }
    
    // 应用模式特定的方法覆盖
    applyModeOverrides(mode) {
        const game = this.game;
        const modeManager = this;
        
        // 覆盖锁定方块方法以支持模式特定逻辑
        game.constructor.prototype.lockPiece = function() {
            // 调用原始方法（使用保存的引用而不是可能已被覆盖的原型方法）
            const originalReturn = modeManager.originalMethods.onLineClear.apply(this);
            
            // 获取清除的行数
            const linesCleared = this.lines - modeManager.lastLines || 0;
            modeManager.lastLines = this.lines;
            
            // 调用模式特定的行清除处理
            if (linesCleared > 0 && mode.onLineClear) {
                mode.onLineClear(this, linesCleared);
            }
            
            // 调用模式特定的方块锁定处理（解谜模式需要）
            if (mode.onPieceLock) {
                mode.onPieceLock(this);
            }
            
            return originalReturn;
        };
        
        // 覆盖游戏循环以支持模式特定更新
        game.constructor.prototype.gameLoop = function(time = 0) {
            if (this.gameOver || this.paused) return;
            
            const deltaTime = time - this.lastTime;
            this.lastTime = time;
            
            this.dropCounter += deltaTime;
            if (this.dropCounter > this.speed) {
                this.dropPiece();
                this.dropCounter = 0;
                
                // 模式特定更新
                if (mode.update) {
                    mode.update(this);
                }
            }
            
            this.draw();
            requestAnimationFrame(this.gameLoop.bind(this));
        };
    }
    
    // 恢复原始方法
    restoreOriginalMethods() {
        if (this.originalMethods) {
            Object.assign(Game.prototype, this.originalMethods);
            this.originalMethods = null;
        }
    }
    
    // 获取当前模式
    getCurrentMode() {
        return this.currentMode;
    }
}

// 导出游戏模式管理器
window.GameModeManager = GameModeManager;