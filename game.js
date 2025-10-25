// 游戏核心逻辑
class Game {
    constructor() {
        // 游戏常量
        this.COLS = 10;
        this.ROWS = 20;
        this.BLOCK_SIZE = 30;
        
        // 获取画布
        this.gameCanvas = document.getElementById('game-canvas');
        this.nextCanvas = document.getElementById('next-canvas');
        this.gameCtx = this.gameCanvas.getContext('2d');
        this.nextCtx = this.nextCanvas.getContext('2d');
        
        // 缓存DOM元素引用以减少查询
        this.scoreElement = document.getElementById('score');
        this.levelElement = document.getElementById('level');
        this.linesElement = document.getElementById('lines');
        
        // 排行榜相关DOM引用
        this.highScoreNotification = document.getElementById('high-score-notification');
        
        // 排行榜初始化 - 使用全局Leaderboard类避免重复声明
        this.leaderboard = window.Leaderboard ? new window.Leaderboard() : new Leaderboard();
        
        // 音频管理器初始化
        this.audioManager = new AudioManager();
        
        // 设置初始画布大小
        this.setupCanvasSizes();
        
        // 游戏状态
        this.board = this.createEmptyBoard();
        this.currentPiece = null;
        this.nextPiece = null;
        this.score = 0;
        this.level = 1;
        this.lines = 0;
        this.gameOver = false;
        this.paused = false;
        this.gameMode = 'classic';
        this.difficulty = 'normal';
        
        // 游戏速度（毫秒）
        this.speed = this.calculateSpeed();
        this.lastTime = 0;
        this.dropCounter = 0;
        
        // 事件监听器
        this.keyListeners = {};
        
        // 特殊砖块系统
        this.hasExtraLife = false;
        this.specialBlockSpawnRate = 0.1; // 10%的概率生成特殊砖块
        
        // 特殊砖块效果状态
        this.slowEffectActive = false;
        
        // 下落动画相关属性
        this.animating = false;
        this.targetY = 0;
        this.animationProgress = 0;
        this.animationSpeed = 0.15; // 增加动画速度因子以提高流畅度
        this.animationFrameId = null;
        
        // 特效相关状态
        this.shakeIntensity = 0;
        this.shakeDuration = 0;
        this.comboActive = false;
        this.comboTimer = 0;
        this.activeEffects = new Map();
        this.lastBlinkTime = 0;
        this.currentBlinkFactor = 0;
        
        // 特殊砖块标识
        this.specialBlockColor = '#FF4444'; // 特殊砖块颜色
        
        // 性能优化：缓存计算结果
        this.lastDrawTime = 0;
        this.drawInterval = 16; // 约60fps
        
        // 初始化游戏
        this.init();
        
        // 初始化排行榜事件监听器
        this.initLeaderboardEventListeners();
    }
    
    // 创建空游戏板
    createEmptyBoard() {
        return Array(this.ROWS).fill().map(() => Array(this.COLS).fill(0));
    }
    
    // 初始化游戏
    init() {
        this.resetGame();
        this.setupEventListeners();
        
        // 添加窗口大小变化事件监听器，适应屏幕旋转
        window.addEventListener('resize', () => this.handleResize());
    }
    
    // 处理窗口大小变化
    handleResize() {
        // 避免频繁更新
        if (this.resizeTimeout) {
            clearTimeout(this.resizeTimeout);
        }
        
        this.resizeTimeout = setTimeout(() => {
            this.setupCanvasSizes();
            // 如果游戏正在运行，重新绘制
            if (this.currentPiece && !this.gameOver) {
                this.draw();
            }
        }, 200); // 延迟200ms执行，避免频繁触发
    }
    
    // 初始化排行榜事件监听器
    initLeaderboardEventListeners() {
        // 查看排行榜按钮
        document.getElementById('view-leaderboard')?.addEventListener('click', () => {
            this.showLeaderboard();
        });
        
        // 关闭排行榜按钮
        document.getElementById('close-leaderboard')?.addEventListener('click', () => {
            this.hideLeaderboard();
        });
        
        // 清除排行榜按钮
        document.getElementById('clear-leaderboard')?.addEventListener('click', () => {
            if (confirm('确定要清除所有排行榜记录吗？此操作不可恢复。')) {
                this.leaderboard.clearLeaderboard();
                this.updateLeaderboardDisplay();
            }
        });
        
        // 点击模态框外部关闭
        const leaderboardModal = document.getElementById('leaderboard-modal');
        if (leaderboardModal) {
            leaderboardModal.addEventListener('click', (e) => {
                if (e.target === leaderboardModal) {
                    this.hideLeaderboard();
                }
            });
        }
    }
    
    // 显示排行榜
    async showLeaderboard(mode, difficulty) {
        mode = mode || 'classic';
        difficulty = difficulty || 'normal';
        const leaderboardModal = document.getElementById('leaderboard-modal');
        
        if (leaderboardModal) {
            // 确保排行榜模态框包含必要的筛选UI
            this.ensureLeaderboardUI();
            
            // 异步加载排行榜数据
            await this.updateLeaderboardDisplay(mode, difficulty);
            
            // 显示模态框
            leaderboardModal.classList.remove('hidden');
        }
    }
    
    // 确保排行榜UI包含必要的元素
    ensureLeaderboardUI() {
        const leaderboardContent = document.getElementById('leaderboard-content');
        
        // 检查并添加加载指示器
        let loadingIndicator = document.getElementById('leaderboard-loading');
        if (!loadingIndicator && leaderboardContent) {
            loadingIndicator = document.createElement('div');
            loadingIndicator.id = 'leaderboard-loading';
            loadingIndicator.style.cssText = `
                display: none;
                text-align: center;
                padding: 20px;
                color: #666;
                font-size: 16px;
            `;
            loadingIndicator.innerHTML = '<div>加载中...</div><div style="margin-top: 10px;">🏆</div>';
            
            // 插入到内容区域之前
            leaderboardContent.parentNode.insertBefore(loadingIndicator, leaderboardContent);
        }
        
        // 检查并添加筛选工具栏
        let filterToolbar = document.getElementById('leaderboard-filter-toolbar');
        if (!filterToolbar && leaderboardContent) {
            filterToolbar = document.createElement('div');
            filterToolbar.id = 'leaderboard-filter-toolbar';
            filterToolbar.style.cssText = `
                margin-bottom: 15px;
                padding-bottom: 15px;
                border-bottom: 1px solid #eee;
            `;
            
            // 添加模式筛选
            filterToolbar.innerHTML = `
                <div style="margin-bottom: 10px;">
                    <h4 style="margin-bottom: 8px; font-size: 14px; color: #666;">游戏模式:</h4>
                    <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                        <button class="leaderboard-mode-btn active" data-mode="classic" style="
                            padding: 6px 12px;
                            border: 1px solid #ddd;
                            background-color: #4CAF50;
                            color: white;
                            border-radius: 4px;
                            cursor: pointer;
                            font-size: 12px;
                            transition: all 0.2s;
                        ">经典</button>
                        <button class="leaderboard-mode-btn" data-mode="timed" style="
                            padding: 6px 12px;
                            border: 1px solid #ddd;
                            background-color: #f5f5f5;
                            color: #333;
                            border-radius: 4px;
                            cursor: pointer;
                            font-size: 12px;
                            transition: all 0.2s;
                        ">限时</button>
                        <button class="leaderboard-mode-btn" data-mode="zen" style="
                            padding: 6px 12px;
                            border: 1px solid #ddd;
                            background-color: #f5f5f5;
                            color: #333;
                            border-radius: 4px;
                            cursor: pointer;
                            font-size: 12px;
                            transition: all 0.2s;
                        ">禅</button>
                    </div>
                </div>
                <div>
                    <h4 style="margin-bottom: 8px; font-size: 14px; color: #666;">难度:</h4>
                    <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                        <button class="leaderboard-difficulty-btn active" data-difficulty="normal" style="
                            padding: 6px 12px;
                            border: 1px solid #ddd;
                            background-color: #2196F3;
                            color: white;
                            border-radius: 4px;
                            cursor: pointer;
                            font-size: 12px;
                            transition: all 0.2s;
                        ">普通</button>
                        <button class="leaderboard-difficulty-btn" data-difficulty="easy" style="
                            padding: 6px 12px;
                            border: 1px solid #ddd;
                            background-color: #f5f5f5;
                            color: #333;
                            border-radius: 4px;
                            cursor: pointer;
                            font-size: 12px;
                            transition: all 0.2s;
                        ">简单</button>
                        <button class="leaderboard-difficulty-btn" data-difficulty="hard" style="
                            padding: 6px 12px;
                            border: 1px solid #ddd;
                            background-color: #f5f5f5;
                            color: #333;
                            border-radius: 4px;
                            cursor: pointer;
                            font-size: 12px;
                            transition: all 0.2s;
                        ">困难</button>
                    </div>
                </div>
            `;
            
            // 插入到加载指示器之后
            const loadingIndicator = document.getElementById('leaderboard-loading');
            if (loadingIndicator) {
                loadingIndicator.parentNode.insertBefore(filterToolbar, loadingIndicator.nextSibling);
            } else {
                leaderboardContent.parentNode.insertBefore(filterToolbar, leaderboardContent);
            }
            
            // 添加事件监听器
            this.setupLeaderboardFilterListeners();
        }
    }
    
    // 设置排行榜筛选事件监听器
    setupLeaderboardFilterListeners() {
        // 移除旧的监听器，避免重复
        const removeListeners = (elements) => {
            elements.forEach(el => {
                const newEl = el.cloneNode(true);
                el.parentNode.replaceChild(newEl, el);
                return newEl;
            });
        };
        
        // 重新获取按钮并添加监听器
        const modeButtons = document.querySelectorAll('.leaderboard-mode-btn');
        const difficultyButtons = document.querySelectorAll('.leaderboard-difficulty-btn');
        
        modeButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const mode = btn.dataset.mode;
                const activeDifficulty = document.querySelector('.leaderboard-difficulty-btn.active').dataset.difficulty;
                this.updateLeaderboardDisplay(mode, activeDifficulty);
            });
        });
        
        difficultyButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const difficulty = btn.dataset.difficulty;
                const activeMode = document.querySelector('.leaderboard-mode-btn.active').dataset.mode;
                this.updateLeaderboardDisplay(activeMode, difficulty);
            });
        });
    }
    
    // 隐藏排行榜
    hideLeaderboard() {
        const leaderboardModal = document.getElementById('leaderboard-modal');
        if (leaderboardModal) {
            leaderboardModal.classList.add('hidden');
        }
    }
    
    // 更新排行榜显示（异步）
    async updateLeaderboardDisplay(mode, difficulty) {
        mode = mode || 'classic';
        difficulty = difficulty || 'normal';
        const leaderboardContent = document.getElementById('leaderboard-content');
        const loadingIndicator = document.getElementById('leaderboard-loading');
        
        // 显示加载状态
        if (loadingIndicator) {
            loadingIndicator.style.display = 'block';
        }
        
        try {
            if (leaderboardContent && this.leaderboard) {
                // 异步获取并显示排行榜
                const html = await this.leaderboard.getFormattedLeaderboardHTML(mode, difficulty);
                leaderboardContent.innerHTML = html;
                
                // 更新当前选中的模式和难度
                this.updateModeDifficultySelection(mode, difficulty);
            }
        } catch (error) {
            console.error('更新排行榜显示失败:', error);
            if (leaderboardContent) {
                leaderboardContent.innerHTML = '<p class="no-scores">加载排行榜失败，请稍后重试</p>';
            }
        } finally {
            // 隐藏加载状态
            if (loadingIndicator) {
                loadingIndicator.style.display = 'none';
            }
        }
    }
    
    // 更新模式和难度选择UI
    updateModeDifficultySelection(selectedMode, selectedDifficulty) {
        // 更新模式按钮状态
        const modeButtons = document.querySelectorAll('.leaderboard-mode-btn');
        modeButtons.forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.mode === selectedMode) {
                btn.classList.add('active');
            }
        });
        
        // 更新难度按钮状态
        const difficultyButtons = document.querySelectorAll('.leaderboard-difficulty-btn');
        difficultyButtons.forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.difficulty === selectedDifficulty) {
                btn.classList.add('active');
            }
        });
    }
    
    // 设置画布大小
    setupCanvasSizes() {
        // 根据屏幕尺寸动态调整方块大小，优化竖屏模式
        const isMobile = window.innerWidth <= 768;
        const isPortrait = window.innerHeight > window.innerWidth;
        
        // 计算最大可用高度（考虑导航栏和底部控制区）
        const availableHeight = window.innerHeight - 300; // 减去顶部和底部UI的估计高度
        
        if (isMobile && isPortrait) {
            // 竖屏模式下，基于高度计算方块大小，确保完整显示
            const optimalBlockSize = Math.min(
                30, // 最大方块大小
                Math.floor(availableHeight / this.ROWS), // 基于高度
                Math.floor((window.innerWidth - 40) / this.COLS) // 基于宽度
            );
            
            // 如果方块大小改变了，更新它
            if (this.BLOCK_SIZE !== optimalBlockSize) {
                this.BLOCK_SIZE = optimalBlockSize;
            }
        }
        
        // 游戏画布大小
        this.gameCanvas.width = this.COLS * this.BLOCK_SIZE;
        this.gameCanvas.height = this.ROWS * this.BLOCK_SIZE;
        
        // 下一个方块画布大小（竖屏模式下适当缩小）
        const nextCanvasSize = isMobile && isPortrait ? Math.max(80, this.BLOCK_SIZE * 3) : Math.max(120, this.BLOCK_SIZE * 4);
        this.nextCanvas.width = nextCanvasSize;
        this.nextCanvas.height = nextCanvasSize;
    }
    
    // 设置方块大小
    setBlockSize(size) {
        this.BLOCK_SIZE = parseInt(size);
        this.setupCanvasSizes();
        // 如果游戏已经在运行，重新绘制
        if (this.currentPiece && !this.gameOver) {
            this.draw();
        }
    }
    
    // 重置游戏
    resetGame() {
        this.board = this.createEmptyBoard();
        this.currentPiece = Tetromino.getRandomTetromino();
        this.nextPiece = Tetromino.getRandomTetromino();
        this.score = 0;
        this.level = 1;
        this.lines = 0;
        this.gameOver = false;
        this.paused = false;
        this.hasExtraLife = false;
        this.slowEffectActive = false;
        this.speed = this.calculateSpeed();
        
        // 重新设置画布大小（以防方块大小已更改）
        this.setupCanvasSizes();
        
        this.updateScoreDisplay();
        this.draw();
        
        // 确保背景音乐在游戏重置后正确播放（如果未静音）
        if (!this.audioManager.isMuted) {
            this.audioManager.startBackgroundMusic();
        }
    }
    
    // 设置事件监听器
    setupEventListeners() {
        // 键盘控制
        document.addEventListener('keydown', (e) => {
            if (this.gameOver || this.paused) return;
            
            switch(e.key) {
                case 'ArrowLeft':
                    this.movePiece(-1, 0);
                    break;
                case 'ArrowRight':
                    this.movePiece(1, 0);
                    break;
                case 'ArrowDown':
                    this.movePiece(0, 1);
                    this.increaseScore(1); // 软下落得分
                    break;
                case 'ArrowUp':
                    this.rotatePiece();
                    break;
                case ' ':
                    this.hardDrop();
                    break;
                case 'p':
                case 'P':
                    this.togglePause();
                    break;
                case 'm':
                case 'M':
                    // 静音切换
                    this.audioManager.toggleMute();
                    // 根据静音状态控制背景音乐
                    if (this.audioManager.isMuted) {
                        this.audioManager.stopBackgroundMusic();
                    } else if (!this.gameOver && !this.paused) {
                        this.audioManager.startBackgroundMusic();
                    }
                    break;
            }
        });
        
        // 音频控制事件监听
        const muteButton = document.getElementById('mute-button');
        const volumeSlider = document.getElementById('volume-slider');
        
        if (muteButton) {
            muteButton.addEventListener('click', () => {
                this.audioManager.toggleMute();
                // 更新按钮图标
                muteButton.textContent = this.audioManager.isMuted ? '🔇' : '🔊';
                // 根据静音状态控制背景音乐
                if (this.audioManager.isMuted) {
                    this.audioManager.stopBackgroundMusic();
                } else if (!this.gameOver && !this.paused) {
                    this.audioManager.startBackgroundMusic();
                }
            });
        }
        
        if (volumeSlider) {
            volumeSlider.addEventListener('input', (e) => {
                this.audioManager.setVolume(parseFloat(e.target.value));
            });
            
            // 初始化音量滑块值
            volumeSlider.value = this.audioManager.volume;
        }
        
        // 触摸控制 - 优化竖屏模式下的响应
        const touchAreas = document.querySelectorAll('.touch-area');
        touchAreas.forEach(area => {
            // 添加touchstart事件（主响应）
            area.addEventListener('touchstart', (e) => {
                e.preventDefault();
                if (this.gameOver || this.paused) return;
                
                // 视觉反馈
                area.style.backgroundColor = 'rgba(0, 150, 255, 1)';
                area.style.transform = 'scale(0.95)';
                
                const action = area.dataset.action;
                this.handleTouchAction(action);
            }, { passive: false });
            
            // 添加touchend事件（恢复视觉状态）
            area.addEventListener('touchend', (e) => {
                e.preventDefault();
                // 恢复视觉状态
                area.style.backgroundColor = '';
                area.style.transform = '';
            }, { passive: false });
            
            // 添加touchcancel事件（防止状态卡在按下）
            area.addEventListener('touchcancel', (e) => {
                e.preventDefault();
                // 恢复视觉状态
                area.style.backgroundColor = '';
                area.style.transform = '';
            }, { passive: false });
        });
    },
    
    // 处理触摸动作 - 优化响应逻辑
    handleTouchAction(action) {
        switch(action) {
            case 'move-left':
                this.movePiece(-1, 0);
                break;
            case 'move-right':
                this.movePiece(1, 0);
                break;
            case 'move-down':
                this.movePiece(0, 1);
                break;
            case 'rotate':
                this.rotatePiece();
                break;
            case 'hard-drop':
                this.hardDrop();
                break;
        }
    }
    
    // 开始游戏
    start() {
        this.lastTime = 0;
        this.gameLoop();
        // 播放游戏开始音效
        this.audioManager.playGameStart();
        // 开始播放背景音乐
        this.audioManager.startBackgroundMusic();
    }
    
    // 暂停/恢复游戏
    togglePause() {
        this.paused = !this.paused;
        if (!this.paused) {
            this.lastTime = 0;
            this.gameLoop();
            // 播放游戏恢复音效
            this.audioManager.playResume();
            // 恢复背景音乐
            this.audioManager.startBackgroundMusic();
        } else {
            // 暂停时停止背景音乐
            this.audioManager.stopBackgroundMusic();
            // 播放暂停音效
            this.audioManager.playPause();
        }
        return this.paused;
    }
    
    // 设置游戏模式
    setGameMode(mode) {
        this.gameMode = mode;
    }
    
    // 设置游戏难度
    setDifficulty(difficulty) {
        this.difficulty = difficulty;
        // 根据难度调整游戏速度
        switch (difficulty) {
            case 'easy':
                // 基础速度降低20%
                this.baseSpeedMultiplier = 1.2;
                break;
            case 'normal':
                this.baseSpeedMultiplier = 1.0;
                break;
            case 'hard':
                // 基础速度增加20%
                this.baseSpeedMultiplier = 0.8;
                break;
            default:
                this.baseSpeedMultiplier = 1.0;
        }
        this.speed = this.calculateSpeed();
    }
    
    // 计算游戏速度
    calculateSpeed() {
        const baseSpeed = {
            easy: 1000,
            normal: 700,
            hard: 400
        };
        
        let speed = baseSpeed[this.difficulty] || baseSpeed.normal;
        // 根据等级调整速度
        speed = Math.max(50, speed - (this.level - 1) * 50);
        // 应用难度乘数
        return speed * (this.baseSpeedMultiplier || 1.0);
    }
    
    // 游戏主循环已在后面定义（包含连击和暂停效果）
    
    // 下落方块 - 直接移动而不使用动画
    dropPiece() {
        // 如果没有当前方块，则不处理新的下落
        if (!this.currentPiece) return;
        
        // 检查是否可以移动
        if (Tetromino.checkCollision(this.currentPiece, this.board, 0, 1)) {
            this.lockPiece();
            this.spawnNextPiece();
            return;
        }
        
        // 直接移动方块
        this.currentPiece.y++;
        // 播放下落音效
        this.audioManager.playDrop();
    }
    
    // 移动方块 - 直接移动而不使用动画
    movePiece(offsetX, offsetY) {
        // 如果没有当前方块，不进行移动
        if (!this.currentPiece) return false;
        
        // 检查是否可以移动
        if (Tetromino.checkCollision(this.currentPiece, this.board, offsetX, offsetY)) {
            return false;
        }
        
        // 直接移动方块，不再区分水平和垂直移动
        if (offsetX !== 0) {
            this.currentPiece.x += offsetX;
            // 播放移动音效
            this.audioManager.playMove();
            return true;
        } else if (offsetY !== 0) {
            // 直接移动垂直位置
            this.currentPiece.y += offsetY;
            // 播放移动音效
            this.audioManager.playMove();
            return true;
        }
        
        return true;
    }
    
    // 旋转方块
    rotatePiece() {
        const rotatedPiece = Tetromino.rotateTetromino(this.currentPiece);
        
        // 尝试墙上踢法
        const kicks = [0, -1, 1, -2, 2];
        
        for (const kick of kicks) {
            if (!Tetromino.checkCollision(rotatedPiece, this.board, kick, 0)) {
                this.currentPiece = { ...rotatedPiece, x: rotatedPiece.x + kick };
                // 播放旋转音效
                this.audioManager.playRotate();
                return true;
            }
        }
        
        return false;
    }
    
    // 硬下落 - 直接下落到最底部
    hardDrop() {
        if (!this.currentPiece || this.paused || this.gameOver) return;
        
        // 清除任何现有的动画状态
        this.stopDropAnimation();
        
        let dropDistance = 0;
        
        // 计算并直接下落到底部
        while (!Tetromino.checkCollision(this.currentPiece, this.board, 0, 1)) {
            this.currentPiece.y++;
            dropDistance++;
        }
        
        // 添加硬下落特效
        if (dropDistance > 5) {
            this.shakeCanvas(5);
            this.gameCanvas.classList.add('hard-drop-effect');
            setTimeout(() => {
                this.gameCanvas.classList.remove('hard-drop-effect');
            }, 300);
        }
        
        // 播放硬下落音效
        this.audioManager.playHardDrop(dropDistance);
        
        // 硬下落得分奖励
        const points = dropDistance * 1;
        this.increaseScore(points); // 硬下落得分
        
        // 添加分数动画
        this.showScoreAnimation(points, 'hard-drop');
        
        // 直接锁定方块并生成下一个
        this.lockPiece();
        this.spawnNextPiece();
    }
    
    // 锁定方块
    lockPiece() {
        // 直接锁定方块，不再处理动画相关逻辑
        
        // 将当前方块添加到游戏板，可能包含特殊砖块
        for (let y = 0; y < this.currentPiece.shape.length; y++) {
            for (let x = 0; x < this.currentPiece.shape[y].length; x++) {
                // 现在支持1和'SPECIAL'作为有效砖块标记
                if (this.currentPiece.shape[y][x] === 1 || this.currentPiece.shape[y][x] === 'SPECIAL') {
                    const boardY = this.currentPiece.y + y;
                    const boardX = this.currentPiece.x + x;
                    
                    // 添加额外的边界检查，确保boardY和boardX在有效范围内
                    if (boardY >= 0 && boardY < this.ROWS && boardX >= 0 && boardX < this.COLS && this.board[boardY]) {
                        // 检查是否需要生成特殊砖块
                        let isSpecial = this.currentPiece.shape[y][x] === 'SPECIAL';
                        let cellValue = this.currentPiece.color; // 默认使用普通颜色
                        
                        // 如果是标记为'SPECIAL'的砖块或随机生成的特殊砖块
                        if (isSpecial || Math.random() < this.specialBlockSpawnRate) {
                            const specialBlock = SpecialBlocks.generateSpecialBlock();
                            if (specialBlock) {
                                // 确保特殊砖块数据结构完整
                                cellValue = {
                                    identifier: 'special',
                                    type: specialBlock.type,
                                    color: specialBlock.color,
                                    active: true,
                                    ...specialBlock
                                };
                            }
                        }
                        
                        // 将砖块数据添加到游戏板
                        this.board[boardY][boardX] = cellValue;
                    }
                }
            }
        }
        
        // 在清除行之前，先查找并触发将被清除的行中的特殊砖块效果
        // 获取将被清除的行的索引
        const rowsToClear = Tetromino.getCompleteRows(this.board);
        
        // 检查并触发特殊砖块效果
        if (rowsToClear.length > 0) {
            // 收集所有将被清除的特殊砖块
            const specialBlocksToTrigger = [];
            for (const rowIndex of rowsToClear) {
                for (let col = 0; col < this.COLS; col++) {
                    const cell = this.board[rowIndex][col];
                    if (typeof cell === 'object' && cell.identifier) {
                        specialBlocksToTrigger.push({
                            type: cell.type,
                            row: rowIndex,
                            col: col
                        });
                    }
                }
            }
            
            // 触发特殊砖块效果
            for (const block of specialBlocksToTrigger) {
                const blockType = SpecialBlocks.types[block.type];
                if (blockType) {
                    blockType.trigger.call(SpecialBlocks, this, block.row, block.col);
                }
            }
        }
        
        // 清除完整行
        const { board: newBoard, linesCleared } = Tetromino.clearLines(this.board);
        this.board = newBoard;
        
        if (linesCleared > 0) {
            // 添加行清除动画效果
            this.animateLineClear(linesCleared);
            
            // 播放行清除音效
            this.audioManager.playLineClear(linesCleared);
            
            this.lines += linesCleared;
            const points = Tetromino.calculateScore(linesCleared, this.level);
            
            // 连击逻辑
            if (this.comboActive) {
                const comboMultiplier = 1 + (this.comboTimer / 1000);
                const comboPoints = Math.floor(points * comboMultiplier);
                this.increaseScore(comboPoints);
                this.showComboMessage(comboMultiplier);
                // 播放连击音效
                this.audioManager.playCombo(comboMultiplier);
            } else {
                this.increaseScore(points);
            }
            
            // 重置连击计时器
            this.comboActive = true;
            this.comboTimer = 5000; // 5秒连击时间
            
            this.updateLevel();
            
            // 添加震动效果
            this.shakeCanvas(linesCleared * 3);
        }
    }
    
    // 生成下一个方块
    spawnNextPiece() {
        // 设置方块的初始位置
        this.currentPiece = {
            ...this.nextPiece,
            x: 3,
            y: 0
        };
        
        // 生成下一个方块
        this.nextPiece = Tetromino.getRandomTetromino();
        
        // 检查游戏是否结束
        if (Tetromino.checkCollision(this.currentPiece, this.board)) {
            this.gameOver = true;
            this.onGameOver();
        }
    }
    
    // 更新等级
    updateLevel() {
        const newLevel = Math.floor(this.lines / 10) + 1;
        if (newLevel > this.level) {
            this.level = newLevel;
            this.speed = this.calculateSpeed();
            this.updateScoreDisplay();
            
            // 播放升级音效
            this.audioManager.playLevelUp(this.level);
            
            // 添加升级特效
            const levelUpElement = document.createElement('div');
            levelUpElement.className = 'level-up-message';
            levelUpElement.textContent = `等级 ${this.level}!`;
            document.body.appendChild(levelUpElement);
            
            // 添加动画
            setTimeout(() => {
                levelUpElement.classList.add('animate');
            }, 10);
            
            // 移除元素
            setTimeout(() => {
                levelUpElement.remove();
            }, 3000);
            
            // 震动效果
            this.shakeCanvas(10);
        }
    }
    
    // 增加得分
    increaseScore(points) {
        this.score += points;
        this.updateScoreDisplay();
        
        // 为分数元素添加脉冲动画
        this.scoreElement.classList.add('score-pulse');
        setTimeout(() => {
            this.scoreElement.classList.remove('score-pulse');
        }, 300);
    }
    
    // 更新分数显示
    updateScoreDisplay() {
        // 使用缓存的DOM引用以提高性能
        this.scoreElement.textContent = this.score;
        this.levelElement.textContent = this.level;
        this.linesElement.textContent = this.lines;
    }
    

    
    // 开始下落动画 - 已不再使用
    startDropAnimation(targetY) {
        // 动画系统已移除，此方法保留但为空
    }
    
    // 震动画布
    shakeCanvas(intensity) {
        this.shakeIntensity = intensity;
        this.shakeDuration = 300; // 震动持续时间
        
        const startShake = () => {
            if (this.shakeDuration <= 0) {
                this.gameCanvas.style.transform = 'translate(0, 0)';
                return;
            }
            
            const x = (Math.random() - 0.5) * this.shakeIntensity;
            const y = (Math.random() - 0.5) * this.shakeIntensity;
            
            this.gameCanvas.style.transform = `translate(${x}px, ${y}px)`;
            this.shakeDuration -= 20;
            
            setTimeout(startShake, 20);
        };
        
        startShake();
    }
    
    // 显示分数动画
    showScoreAnimation(points, type) {
        const scorePopup = document.createElement('div');
        scorePopup.className = `score-popup ${type}`;
        scorePopup.textContent = `+${points}`;
        
        // 定位在游戏画布中心
        const rect = this.gameCanvas.getBoundingClientRect();
        scorePopup.style.left = `${rect.left + rect.width / 2}px`;
        scorePopup.style.top = `${rect.top + rect.height / 2}px`;
        
        document.body.appendChild(scorePopup);
        
        // 添加动画类
        setTimeout(() => {
            scorePopup.classList.add('animate');
        }, 10);
        
        // 移除元素
        setTimeout(() => {
            scorePopup.remove();
        }, 1500);
    }
    
    // 绘制特殊砖块效果
    drawSpecialBlockEffect(row, col, effectType) {
        const x = col * this.BLOCK_SIZE;
        const y = row * this.BLOCK_SIZE;
        
        // 根据效果类型添加不同的视觉效果
        switch(effectType) {
            case 'bomb':
                // 爆炸效果
                this.gameCanvas.classList.add('bomb-effect');
                setTimeout(() => {
                    this.gameCanvas.classList.remove('bomb-effect');
                }, 500);
                break;
            case 'colorSwap':
                // 变色效果
                this.gameCtx.fillStyle = 'rgba(255, 255, 255, 0.8)';
                this.gameCtx.fillRect(x - 10, y - 10, this.BLOCK_SIZE + 20, this.BLOCK_SIZE + 20);
                break;
        }
    }
    
    // 连击消息显示
    showComboMessage(multiplier) {
        const comboElement = document.createElement('div');
        comboElement.className = 'combo-message';
        comboElement.textContent = `连击! x${multiplier.toFixed(1)}`;
        
        document.body.appendChild(comboElement);
        
        // 添加动画
        setTimeout(() => {
            comboElement.classList.add('animate');
        }, 10);
        
        // 移除元素
        setTimeout(() => {
            comboElement.remove();
        }, 2000);
    }
    
    // 行清除动画
    animateLineClear(linesCleared) {
        // 添加行清除动画类
        this.gameCanvas.classList.add('line-clear-effect');
        
        setTimeout(() => {
            this.gameCanvas.classList.remove('line-clear-effect');
        }, 500);
        
        // 创建特殊的清除效果
        const clearParticles = document.createElement('div');
        clearParticles.className = 'clear-particles';
        document.body.appendChild(clearParticles);
        
        // 移除粒子元素
        setTimeout(() => {
            clearParticles.remove();
        }, 1000);
    }
    
    // 缓动函数 - 让下落动画更自然
    easeOutCubic(t) {
        return 1 - Math.pow(1 - t, 3);
    }
    
    // 下落动画处理 - 已不再使用
    updateDropAnimation() {
        // 动画系统已移除，此方法保留但为空
    }
    
    // 停止下落动画 - 简化版本
    stopDropAnimation() {
        // 重置动画状态变量，但不再处理动画帧
        this.animating = false;
        this.animationProgress = 0;
    }
    
    // 显示道具效果（辅助方法，供特殊砖块系统使用）
    showPowerupEffect(message) {
        // 创建消息元素
        const messageElement = document.createElement('div');
        messageElement.className = 'powerup-message';
        messageElement.textContent = message;
        messageElement.style.cssText = `
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background-color: rgba(0, 0, 0, 0.8);
            color: white;
            padding: 15px 25px;
            border-radius: 10px;
            font-size: 1.2em;
            z-index: 1000;
            animation: fadeInOut 2s ease-in-out;
        `;
        
        // 添加动画样式
        const style = document.createElement('style');
        style.textContent = `
            @keyframes fadeInOut {
                0% { opacity: 0; transform: translate(-50%, -50%) scale(0.5); }
                20% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
                80% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
                100% { opacity: 0; transform: translate(-50%, -50%) scale(0.5); }
            }
        `;
        document.head.appendChild(style);
        
        document.body.appendChild(messageElement);
        
        // 2秒后移除消息
        setTimeout(() => {
            messageElement.remove();
            style.remove();
        }, 2000);
    }
    
    // 激活生命道具（供特殊砖块系统调用）
    activateExtraLife() {
        this.hasExtraLife = true;
        this.increaseScore(100);
        SpecialBlocks.showExtraLifeIndicator(this);
        SpecialBlocks.showEffect('获得额外生命！', this);
        // 播放道具音效
        this.audioManager.playPowerup('extraLife');
    }
    
    // 游戏结束处理
    onGameOver() {
        if (this.hasExtraLife) {
            this.hasExtraLife = false;
            this.board = this.createEmptyBoard();
            this.gameOver = false;
            this.spawnNextPiece();
            this.gameLoop();
            // 播放生命恢复音效
            this.audioManager.playExtraLife();
            // 确保背景音乐在生命恢复后继续播放
            this.audioManager.startBackgroundMusic();
        } else {
            // 停止背景音乐
            this.audioManager.stopBackgroundMusic();
            // 播放游戏结束音效
            this.audioManager.playGameOver();
            
            document.getElementById('final-score').textContent = this.score;
            document.getElementById('final-lines').textContent = this.lines;
            document.getElementById('final-level').textContent = this.level;
            
            // 显示游戏结束界面
            const gameOverElement = document.getElementById('game-over');
            if (gameOverElement) {
                gameOverElement.classList.remove('hidden');
            }
            
            // 异步检查并提交分数到排行榜
            this.submitScoreToLeaderboard();
        }
    }
    
    // 异步提交分数到排行榜
    async submitScoreToLeaderboard() {
        // 先检查是否可能是高分
        const possibleHighScore = await this.checkPossibleHighScore();
        
        if (possibleHighScore) {
            // 显示玩家名称输入模态框
            this.showPlayerNameModal();
        } else {
            // 不是高分，直接保存为匿名
            await this.saveScoreToLeaderboard('匿名');
        }
    }
    
    // 检查是否可能是高分
    async checkPossibleHighScore() {
        try {
            const leaderboard = await this.leaderboard.getLeaderboard(this.gameMode, this.difficulty);
            // 如果排行榜未满，或者分数高于最后一名
            return leaderboard.length < this.leaderboard.maxEntries || 
                   (leaderboard.length > 0 && this.score > leaderboard[leaderboard.length - 1].score);
        } catch (error) {
            console.error('检查高分失败:', error);
            // 出错时假设是高分，让用户输入名称
            return true;
        }
    }
    
    // 显示玩家名称输入模态框
    showPlayerNameModal() {
        // 确保模态框存在
        let modal = document.getElementById('player-name-modal');
        if (!modal) {
            // 创建模态框
            modal = this.createPlayerNameModal();
        }
        
        // 显示模态框
        modal.classList.remove('hidden');
        
        // 聚焦输入框
        const nameInput = document.getElementById('player-name-input');
        if (nameInput) {
            nameInput.focus();
        }
        
        // 设置提交按钮事件
        const submitBtn = document.getElementById('submit-name-btn');
        if (submitBtn) {
            submitBtn.onclick = () => this.handleNameSubmit();
        }
        
        // 设置取消按钮事件
        const cancelBtn = document.getElementById('cancel-name-btn');
        if (cancelBtn) {
            cancelBtn.onclick = () => this.hidePlayerNameModal();
        }
        
        // 添加回车键提交
        if (nameInput) {
            nameInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    this.handleNameSubmit();
                }
            });
        }
    }
    
    // 创建玩家名称输入模态框
    createPlayerNameModal() {
        const modal = document.createElement('div');
        modal.id = 'player-name-modal';
        modal.className = 'modal hidden';
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.7);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 1000;
        `;
        
        const content = document.createElement('div');
        content.className = 'modal-content';
        content.style.cssText = `
            background-color: white;
            padding: 30px;
            border-radius: 10px;
            text-align: center;
            max-width: 400px;
            width: 90%;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
        `;
        
        content.innerHTML = `
            <h2 style="color: #333; margin-bottom: 20px;">恭喜！你获得了高分！</h2>
            <p style="color: #666; margin-bottom: 20px;">请输入你的名字记录到排行榜：</p>
            <input 
                type="text" 
                id="player-name-input" 
                placeholder="输入名字（1-15个字符）"
                maxlength="15"
                style="
                    width: 100%;
                    padding: 10px;
                    font-size: 16px;
                    border: 2px solid #ddd;
                    border-radius: 5px;
                    margin-bottom: 20px;
                    box-sizing: border-box;
                "
            />
            <div style="display: flex; gap: 10px; justify-content: center;">
                <button 
                    id="cancel-name-btn"
                    style="
                        padding: 10px 20px;
                        font-size: 16px;
                        background-color: #999;
                        color: white;
                        border: none;
                        border-radius: 5px;
                        cursor: pointer;
                    "
                >
                    取消
                </button>
                <button 
                    id="submit-name-btn"
                    style="
                        padding: 10px 20px;
                        font-size: 16px;
                        background-color: #4CAF50;
                        color: white;
                        border: none;
                        border-radius: 5px;
                        cursor: pointer;
                    "
                >
                    保存
                </button>
            </div>
        `;
        
        modal.appendChild(content);
        document.body.appendChild(modal);
        return modal;
    }
    
    // 隐藏玩家名称模态框
    hidePlayerNameModal() {
        const modal = document.getElementById('player-name-modal');
        if (modal) {
            modal.classList.add('hidden');
        }
    }
    
    // 处理名称提交
    async handleNameSubmit() {
        const nameInput = document.getElementById('player-name-input');
        if (!nameInput) return;
        
        let playerName = nameInput.value.trim() || '匿名';
        
        // 隐藏模态框
        this.hidePlayerNameModal();
        
        // 保存分数
        const result = await this.saveScoreToLeaderboard(playerName);
        
        // 如果是新的最高分，显示恭喜信息
        if (result && result.isNewHighScore) {
            this.showCongratulationsModal(result.rank);
            if (this.highScoreNotification) {
                this.highScoreNotification.classList.remove('hidden');
                this.animateHighScore();
                this.audioManager.playHighScore();
            }
        }
    }
    
    // 保存分数到排行榜
    async saveScoreToLeaderboard(playerName) {
        try {
            const result = await this.leaderboard.addScore(
                this.score, 
                this.lines, 
                this.level, 
                this.gameMode, 
                this.difficulty,
                playerName
            );
            return result;
        } catch (error) {
            console.error('保存分数失败:', error);
            return null;
        }
    }
    
    // 显示恭喜模态框
    showCongratulationsModal(rank) {
        // 确保模态框存在
        let modal = document.getElementById('congrats-modal');
        if (!modal) {
            // 创建模态框
            modal = this.createCongratulationsModal();
        }
        
        // 更新排名显示
        const rankText = document.getElementById('congrats-rank');
        if (rankText) {
            rankText.textContent = `第 ${rank} 名`;
        }
        
        // 显示模态框
        modal.classList.remove('hidden');
        
        // 设置关闭按钮事件
        const closeBtn = document.getElementById('close-congrats-btn');
        if (closeBtn) {
            closeBtn.onclick = () => {
                modal.classList.add('hidden');
            };
        }
    }
    
    // 创建恭喜模态框
    createCongratulationsModal() {
        const modal = document.createElement('div');
        modal.id = 'congrats-modal';
        modal.className = 'modal hidden';
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.7);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 1000;
            animation: fadeIn 0.3s ease-out;
        `;
        
        const content = document.createElement('div');
        content.className = 'modal-content';
        content.style.cssText = `
            background: linear-gradient(135deg, #ff9a9e 0%, #fad0c4 99%, #fad0c4 100%);
            padding: 30px;
            border-radius: 15px;
            text-align: center;
            max-width: 400px;
            width: 90%;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
            animation: slideIn 0.5s ease-out;
        `;
        
        content.innerHTML = `
            <h2 style="color: #fff; text-shadow: 2px 2px 4px rgba(0,0,0,0.3); margin-bottom: 15px; font-size: 28px;">🎉 恭喜！ 🎉</h2>
            <p style="color: #fff; text-shadow: 1px 1px 2px rgba(0,0,0,0.3); margin-bottom: 10px; font-size: 20px;">你获得了新的高分！</p>
            <p style="color: #fff; text-shadow: 1px 1px 2px rgba(0,0,0,0.3); margin-bottom: 25px; font-size: 24px; font-weight: bold;" id="congrats-rank">第 1 名</p>
            <button 
                id="close-congrats-btn"
                style="
                    padding: 12px 30px;
                    font-size: 18px;
                    background-color: rgba(255, 255, 255, 0.9);
                    color: #ff6b6b;
                    border: none;
                    border-radius: 25px;
                    cursor: pointer;
                    font-weight: bold;
                    transition: all 0.3s ease;
                "
                onmouseover="this.style.backgroundColor = '#fff'; this.style.transform = 'scale(1.05)';"
                onmouseout="this.style.backgroundColor = 'rgba(255, 255, 255, 0.9)'; this.style.transform = 'scale(1)';"
            >
                太棒了！
            </button>
        `;
        
        modal.appendChild(content);
        document.body.appendChild(modal);
        
        // 添加动画样式
        const style = document.createElement('style');
        style.textContent = `
            @keyframes fadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
            }
            @keyframes slideIn {
                from { 
                    opacity: 0;
                    transform: translateY(-50px) scale(0.9);
                }
                to { 
                    opacity: 1;
                    transform: translateY(0) scale(1);
                }
            }
        `;
        document.head.appendChild(style);
        
        return modal;
    }
    
    // 高分庆祝动画
    animateHighScore() {
        var notification = this.highScoreNotification;
        if (notification) {
            notification.style.animation = 'none';
            
            // 强制重排
            notification.offsetHeight;
            
            // 重新启动动画
            notification.style.animation = 'highScoreCelebration 0.6s ease-in-out';
            
            // 添加额外的闪烁效果
            var flashCount = 0;
            var flashInterval = setInterval(function() {
                notification.style.opacity = notification.style.opacity === '0.8' ? '1' : '0.8';
                flashCount++;
                
                if (flashCount >= 10) {
                    clearInterval(flashInterval);
                    notification.style.opacity = '1';
                }
            }, 200);
        }
    }
    
    // 绘制游戏 - 优化版本
    draw() {
        // 性能优化：只有在需要时才清空和重绘
        if (!this.currentPiece && !this.nextPiece && !this.paused) return;
        
        // 清空画布
        this.gameCtx.clearRect(0, 0, this.gameCanvas.width, this.gameCanvas.height);
        this.nextCtx.clearRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);
        
        // 绘制游戏板
        this.drawBoard();
        
        // 绘制当前方块
        if (this.currentPiece) {
            this.drawPiece(this.currentPiece, this.gameCtx, this.BLOCK_SIZE);
        }
        
        // 绘制下一个方块
        if (this.nextPiece) {
            this.drawPiece(this.nextPiece, this.nextCtx, 20, true);
        }
        
        // 绘制暂停状态
        if (this.paused) {
            this.drawPauseOverlay();
        }
    }
    
    // 绘制游戏板
    drawBoard() {
        for (let row = 0; row < this.ROWS; row++) {
            for (let col = 0; col < this.COLS; col++) {
                const cell = this.board[row][col];
                if (cell) {
                    this.drawBlock(col * this.BLOCK_SIZE, row * this.BLOCK_SIZE, cell, this.gameCtx, this.BLOCK_SIZE);
                }
            }
        }
    }
    
    // 绘制方块 - 优化版本
    drawPiece(piece, ctx, blockSize, isNext = false) {
        const { shape, color } = piece;
        const offsetX = isNext ? (this.nextCanvas.width - shape[0].length * blockSize) / 2 : 0;
        const offsetY = isNext ? (this.nextCanvas.height - shape.length * blockSize) / 2 : 0;
        
        // 计算动画中的Y位置
        const animatedY = this.animating && piece === this.currentPiece 
            ? piece.y + (this.targetY - piece.y) * this.easeOutCubic(this.animationProgress) 
            : piece.y;
        
        // 特殊砖块标识
        const isSpecialBlock = color === this.specialBlockColor;
        
        // 性能优化：避免在循环中创建临时对象
        let displayColor = color;
        
        // 优化闪烁效果计算 - 每秒更新约5次而不是每帧
        const isAnimatingSpecial = (isSpecialBlock || shape[0].some(cell => cell === 'SPECIAL')) && !isNext;
        let blinkFactor;
        
        if (isAnimatingSpecial) {
            // 性能优化：限制闪烁效果的计算频率
            const currentTime = Date.now();
            if (!this.lastBlinkTime || currentTime - this.lastBlinkTime > 200) {
                this.lastBlinkTime = currentTime;
                this.currentBlinkFactor = 0.7 + 0.3 * Math.sin(currentTime / 200);
            }
            blinkFactor = this.currentBlinkFactor;
        }
        
        for (let row = 0; row < shape.length; row++) {
            for (let col = 0; col < shape[row].length; col++) {
                // 现在支持1和'SPECIAL'作为有效砖块标记
                if (shape[row][col] === 1 || shape[row][col] === 'SPECIAL') {
                    const x = isNext ? offsetX + col * blockSize : (piece.x + col) * blockSize;
                    const y = isNext ? offsetY + row * blockSize : (animatedY + row) * blockSize;
                    
                    // 为特殊砖块添加额外的闪烁效果
                    if ((isSpecialBlock || shape[row][col] === 'SPECIAL') && !isNext) {
                        displayColor = this.adjustBrightness(color, blinkFactor);
                    }
                    
                    this.drawBlock(x, y, displayColor, ctx, blockSize);
                }
            }
        }
    }
    
    // 调整颜色亮度 - 优化版本
    adjustBrightness(color, factor) {
        // 性能优化：缓存常用颜色计算结果
        if (!this.colorCache) {
            this.colorCache = new Map();
        }
        
        const cacheKey = `${color}-${factor}`;
        if (this.colorCache.has(cacheKey)) {
            return this.colorCache.get(cacheKey);
        }
        
        // 解析RGB值
        const hex = color.replace('#', '');
        const r = parseInt(hex.substr(0, 2), 16);
        const g = parseInt(hex.substr(2, 2), 16);
        const b = parseInt(hex.substr(4, 2), 16);
        
        // 应用亮度因子
        const newR = Math.min(255, Math.floor(r * factor));
        const newG = Math.min(255, Math.floor(g * factor));
        const newB = Math.min(255, Math.floor(b * factor));
        
        // 转换回十六进制 - 优化版本
        const toHex = (c) => c < 16 ? '0' + c.toString(16) : c.toString(16);
        const result = '#' + toHex(newR) + toHex(newG) + toHex(newB);
        
        // 缓存结果
        this.colorCache.set(cacheKey, result);
        
        // 限制缓存大小以避免内存泄漏
        if (this.colorCache.size > 100) {
            // 删除最早的缓存项
            const firstKey = this.colorCache.keys().next().value;
            this.colorCache.delete(firstKey);
        }
        
        return result;
    }
    
    // 绘制单个方块
    drawBlock(x, y, blockData, ctx, blockSize) {
        // 确定方块颜色
        let color;
        let isSpecialBlock = false;
        let blockType = null;
        
        // 处理下落中的特殊砖块标记
        if (blockData === 'SPECIAL') {
            // 使用特殊砖块的默认颜色（可以根据需要更改）
            color = '#FF4444';
            isSpecialBlock = true;
            // 由于这是下落中的特殊砖块，我们还没有确定具体类型
            // 但仍然需要显示特殊效果
        } else if (typeof blockData === 'object' && blockData.identifier) {
            // 已经固定在游戏板上的特殊砖块
            color = blockData.color;
            isSpecialBlock = true;
            blockType = blockData.type;
        } else {
            // 普通砖块
            color = blockData;
        }
        
        // 对于特殊砖块，添加闪烁效果
        let displayColor = color;
        if (isSpecialBlock) {
            // 计算闪烁效果（基于时间的正弦函数）
            const time = Date.now();
            const flashIntensity = (Math.sin(time * 0.005) + 1) / 2; // 0到1之间的闪烁强度
            
            // 调整颜色亮度
            displayColor = this.adjustBrightness(color, 0.8 + flashIntensity * 0.4);
        }
        
        ctx.fillStyle = displayColor;
        ctx.fillRect(x, y, blockSize, blockSize);
        
        // 添加边框和高光效果
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, blockSize, blockSize);
        
        // 为特殊砖块添加标识
        if (isSpecialBlock) {
            // 在砖块中心绘制一个小图标或符号
            ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
            ctx.font = '12px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            
            // 根据特殊砖块类型显示不同的标识
            let symbol = '?';
            if (blockData === 'SPECIAL') {
                // 下落中的特殊砖块显示问号
                symbol = '?';
            } else if (blockType) {
                // 已经固定的特殊砖块显示具体类型图标
                switch (blockType) {
                    case 'bomb': symbol = '💣'; break;
                    case 'scoreBoost': symbol = '⭐'; break;
                    case 'extraLife': symbol = '❤️'; break;
                    case 'slow': symbol = '⏱️'; break;
                    case 'clear': symbol = '🌀'; break;
                    case 'colorSwap': symbol = '🌈'; break;
                    case 'gravity': symbol = '⚖️'; break;
                }
            }
            
            ctx.fillText(symbol, x + blockSize/2, y + blockSize/2);
        }
        
        // 添加高光
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.fillRect(x + 2, y + 2, blockSize - 4, blockSize / 2);
        
        // 添加阴影
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.fillRect(x + 2, y + blockSize / 2, blockSize - 4, blockSize / 2 - 2);
    }
    
    // 绘制暂停覆盖层
    drawPauseOverlay() {
        this.gameCtx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        this.gameCtx.fillRect(0, 0, this.gameCanvas.width, this.gameCanvas.height);
        
        // 添加暂停动画效果
        this.gameCanvas.classList.add('pause-effect');
        
        // 绘制暂停文字
        this.gameCtx.fillStyle = 'white';
        this.gameCtx.font = 'bold 36px Arial';
        this.gameCtx.textAlign = 'center';
        this.gameCtx.fillText('已暂停', this.gameCanvas.width / 2, this.gameCanvas.height / 2);
        
        // 绘制继续提示
        this.gameCtx.font = '18px Arial';
        this.gameCtx.fillText('按 P 继续', this.gameCanvas.width / 2, this.gameCanvas.height / 2 + 40);
    }
    
    // 游戏主循环更新
    gameLoop(time = 0) {
        if (this.gameOver || this.paused) {
            // 如果暂停，移除暂停效果类
            if (!this.paused && this.gameCanvas.classList.contains('pause-effect')) {
                this.gameCanvas.classList.remove('pause-effect');
            }
            return;
        }
        
        const deltaTime = time - this.lastTime;
        this.lastTime = time;
        
        // 更新连击计时器
        if (this.comboActive) {
            this.comboTimer -= deltaTime;
            if (this.comboTimer <= 0) {
                this.comboActive = false;
            }
        }
        
        // 移除动画更新以确保自然下落正常工作
        
        // 直接处理自然下落，不依赖动画状态
        this.dropCounter += deltaTime;
        if (this.dropCounter > this.speed) {
            this.dropPiece();
            this.dropCounter = 0;
        }
        
        this.draw();
        requestAnimationFrame(this.gameLoop.bind(this));
    }
}

// 导出游戏类
window.Game = Game;