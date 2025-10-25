// 主游戏逻辑，连接所有模块

// 全局变量
let game = null;
let gameModeManager = null;

// 性能优化：使用Map存储事件处理函数，便于管理和移除
let eventHandlers = new Map();

// DOM 元素 - 保持兼容性同时添加缓存
const menuElement = document.getElementById('menu');
const gameContainerElement = document.getElementById('game-container');
const gameOverElement = document.getElementById('game-over');
const pauseButton = document.getElementById('pause-btn');
const restartButton = document.getElementById('restart-btn');
const menuButton = document.getElementById('menu-btn');
const playAgainButton = document.getElementById('play-again');
const backToMenuButton = document.getElementById('back-to-menu');
const difficultySelect = document.getElementById('difficulty');
const themeSelect = document.getElementById('theme');
const blockSizeSelect = document.getElementById('block-size');
const gameCanvas = document.getElementById('game-canvas');
const nextCanvas = document.getElementById('next-canvas');
const modeButtons = {
    classic: document.getElementById('classic-mode'),
    timed: document.getElementById('timed-mode'),
    zen: document.getElementById('zen-mode'),
    puzzle: document.getElementById('puzzle-mode')
};

// 性能优化：防抖函数
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// 性能优化：清理游戏事件
function cleanupGameEvents() {
    // 移除所有注册的事件监听器
    for (const [event, handler] of eventHandlers) {
        if (typeof handler === 'function') {
            document.removeEventListener(event, handler);
        }
    }
    eventHandlers.clear();
    
    // 移除虚拟按钮
    const virtualControls = document.getElementById('virtual-controls');
    if (virtualControls) {
        virtualControls.remove();
    }
}

// 初始化游戏
function initGame() {
    // 初始化主题系统
    Themes.init();
    
    // 设置主题选择器
    themeSelect.value = Themes.getCurrentTheme();
    
    // 设置事件监听器
    setupEventListeners();
    setupTutorialListeners();
    
    // 检查是否首次访问，如果是则显示引导，否则显示菜单
    if (!localStorage.getItem('tetris-tutorial-complete')) {
        showTutorial();
    } else {
        showMenu();
    }
}

// 显示游戏引导
function showTutorial() {
    const tutorialModal = document.getElementById('tutorial-modal');
    if (tutorialModal) {
        tutorialModal.style.display = 'flex';
    }
}

// 隐藏游戏引导
function hideTutorial() {
    const tutorialModal = document.getElementById('tutorial-modal');
    if (tutorialModal) {
        tutorialModal.style.display = 'none';
        // 标记引导已完成
        localStorage.setItem('tetris-tutorial-complete', 'true');
    }
    // 显示菜单
    showMenu();
}

// 设置引导事件监听器
function setupTutorialListeners() {
    const closeBtn = document.getElementById('close-tutorial');
    const nextBtn = document.getElementById('next-step');
    const prevBtn = document.getElementById('prev-step');
    const finishBtn = document.getElementById('finish-tutorial');
    const steps = document.querySelectorAll('.step');
    let currentStep = 0;
    
    function updateStep() {
        steps.forEach((step, index) => {
            if (index === currentStep) {
                step.classList.remove('hidden');
                step.classList.add('active');
            } else {
                step.classList.add('hidden');
                step.classList.remove('active');
            }
        });
        
        prevBtn.disabled = currentStep === 0;
        nextBtn.classList.toggle('hidden', currentStep === steps.length - 1);
        finishBtn.classList.toggle('hidden', currentStep !== steps.length - 1);
    }
    
    if (closeBtn) {
        closeBtn.addEventListener('click', hideTutorial);
    }
    
    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            if (currentStep < steps.length - 1) {
                currentStep++;
                updateStep();
            }
        });
    }
    
    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            if (currentStep > 0) {
                currentStep--;
                updateStep();
            }
        });
    }
    
    if (finishBtn) {
        finishBtn.addEventListener('click', hideTutorial);
    }
    
    // 初始化显示
    updateStep();
}

// 设置事件监听器 - 优化版本
function setupEventListeners() {
    // 模式按钮
    for (const [mode, button] of Object.entries(modeButtons)) {
        // 使用命名函数以便后续可以移除
        const handler = () => startGameWithMode(mode);
        button.addEventListener('click', handler);
        eventHandlers.set(`mode-${mode}`, { element: button, event: 'click', handler });
    }
    
    // 游戏控制按钮
    pauseButton.addEventListener('click', togglePause);
    restartButton.addEventListener('click', restartGame);
    menuButton.addEventListener('click', showMenu);
    
    // 游戏结束按钮
    playAgainButton.addEventListener('click', playAgain);
    backToMenuButton.addEventListener('click', showMenu);
    
    // 显示排行榜按钮事件
    const showLeaderboardBtn = document.getElementById('show-leaderboard-btn');
    if (showLeaderboardBtn) {
        showLeaderboardBtn.addEventListener('click', async () => {
            if (game) {
                await game.showLeaderboard();
            }
        });
    }
    
    // 设置更改 - 性能优化：使用防抖优化频繁更改
    difficultySelect.addEventListener('change', updateDifficulty);
    themeSelect.addEventListener('change', debounce(changeTheme, 200));
    
    // 禁用触摸设备上的双指缩放
    const preventZoomHandler = (e) => {
        if (e.touches && e.touches.length > 1) {
            e.preventDefault();
        }
    };
    document.addEventListener('touchmove', preventZoomHandler, { passive: false });
    eventHandlers.set('touchmove', preventZoomHandler);
}

// 以指定模式开始游戏 - 优化版本
function startGameWithMode(mode) {
    // 隐藏菜单
    menuElement.classList.add('hidden');
    gameContainerElement.classList.remove('hidden');
    gameOverElement.classList.add('hidden');
    
    // 清理旧事件
    cleanupGameEvents();
    
    // 初始化游戏
    if (!game) {
        game = new Game();
        gameModeManager = new GameModeManager(game);
    }
    
    // 设置游戏模式、难度和方块大小
    game.setDifficulty(difficultySelect.value);
    game.setBlockSize(blockSizeSelect.value);
    gameModeManager.setMode(mode);
    
    // 开始游戏
    game.start();
}

// 暂停/恢复游戏
function togglePause() {
    if (game) {
        const isPaused = game.togglePause();
        pauseButton.textContent = isPaused ? '继续' : '暂停';
    }
}

// 重新开始游戏
function restartGame() {
    if (game) {
        // 获取当前模式
        const currentMode = gameModeManager.getCurrentMode();
        
        // 重新初始化游戏
        gameModeManager.setMode(currentMode);
        
        // 重置暂停按钮
        pauseButton.textContent = '暂停';
        
        // 开始游戏
        game.start();
    }
}

// 再玩一次
function playAgain() {
    if (game) {
        // 获取当前模式
        const currentMode = gameModeManager.getCurrentMode();
        
        // 隐藏游戏结束界面
        gameOverElement.classList.add('hidden');
        gameContainerElement.classList.remove('hidden');
        
        // 重新初始化游戏
        gameModeManager.setMode(currentMode);
        
        // 重置暂停按钮
        pauseButton.textContent = '暂停';
        
        // 开始游戏
        game.start();
    }
}

// 显示菜单 - 优化版本
function showMenu() {
    // 停止当前游戏
    if (game) {
        game.gameOver = true;
        // 清理模式特定资源
        if (gameModeManager && GameModes[gameModeManager.getCurrentMode()]?.cleanup) {
            GameModes[gameModeManager.getCurrentMode()].cleanup();
        }
        // 清理游戏事件
        if (typeof cleanupGameEvents === 'function') {
            cleanupGameEvents();
        }
    }
    
    // 显示菜单，隐藏游戏和游戏结束界面 - 确保DOM元素存在
    const menuElement = document.getElementById('menu');
    const gameContainerElement = document.getElementById('game-container');
    const gameOverElement = document.getElementById('game-over');
    
    if (menuElement) menuElement.classList.remove('hidden');
    if (gameContainerElement) gameContainerElement.classList.add('hidden');
    if (gameOverElement) gameOverElement.classList.add('hidden');
    
    // 重置游戏实例
    game = null;
    gameModeManager = null;
}

// 更新难度
function updateDifficulty() {
    if (game) {
        game.setDifficulty(difficultySelect.value);
    }
}

// 更改主题
function changeTheme() {
    Themes.switchTheme(themeSelect.value);
}

// 添加键盘快捷键 - 优化版本
function setupKeyboardShortcuts() {
    const handleKeyDown = (e) => {
        // 暂停/继续游戏 (P键)
        if (e.key.toLowerCase() === 'p' && !menuElement.classList.contains('hidden')) {
            togglePause();
            e.preventDefault(); // 阻止默认行为
        }
        
        // 重新开始 (R键)
        if (e.key.toLowerCase() === 'r' && !menuElement.classList.contains('hidden')) {
            restartGame();
            e.preventDefault();
        }
        
        // 返回菜单 (Escape键)
        if (e.key === 'Escape') {
            if (!gameOverElement.classList.contains('hidden')) {
                showMenu();
            } else if (!menuElement.classList.contains('hidden')) {
                // 如果游戏正在进行，先暂停
                if (game && !game.paused) {
                    togglePause();
                }
                // 显示确认对话框
                if (confirm('确定要返回菜单吗？当前进度将会丢失。')) {
                    showMenu();
                } else {
                    // 如果用户取消，恢复游戏
                    togglePause();
                }
            }
            e.preventDefault();
        }
        
        // 方块控制键 - 仅在游戏进行中处理
        if (game && !game.gameOver && !game.paused) {
            switch (e.key) {
                case 'ArrowLeft':
                    game.movePiece(-1, 0);
                    e.preventDefault();
                    break;
                case 'ArrowRight':
                    game.movePiece(1, 0);
                    e.preventDefault();
                    break;
                case 'ArrowDown':
                    game.movePiece(0, 1);
                    game.increaseScore(1);
                    e.preventDefault();
                    break;
                case 'ArrowUp':
                    game.rotatePiece();
                    e.preventDefault();
                    break;
                case ' ':
                    game.hardDrop();
                    e.preventDefault();
                    break;
            }
        }
    };
    
    document.addEventListener('keydown', handleKeyDown);
    eventHandlers.set('keydown', handleKeyDown);
}

// 添加触摸控制支持（移动设备）
function setupTouchControls() {
    const gameCanvas = document.getElementById('game-canvas');
    let touchStartX = 0;
    let touchStartY = 0;
    
    // 触摸开始
    gameCanvas.addEventListener('touchstart', (e) => {
        if (game && !game.gameOver && !game.paused) {
            const touch = e.touches[0];
            touchStartX = touch.clientX;
            touchStartY = touch.clientY;
            e.preventDefault();
        }
    }, { passive: false });
    
    // 触摸结束
    gameCanvas.addEventListener('touchend', (e) => {
        if (game && !game.gameOver && !game.paused) {
            const touch = e.changedTouches[0];
            const touchEndX = touch.clientX;
            const touchEndY = touch.clientY;
            
            const diffX = touchEndX - touchStartX;
            const diffY = touchEndY - touchStartY;
            
            // 判断滑动方向
            if (Math.abs(diffX) > Math.abs(diffY)) {
                // 水平滑动
                if (diffX > 50) {
                    game.movePiece(1, 0); // 向右移动
                } else if (diffX < -50) {
                    game.movePiece(-1, 0); // 向左移动
                }
            } else {
                // 垂直滑动
                if (diffY > 50) {
                    game.movePiece(0, 1); // 向下移动
                    game.increaseScore(1);
                } else if (diffY < -50) {
                    game.rotatePiece(); // 向上滑动旋转
                }
            }
            e.preventDefault();
        }
    }, { passive: false });
    
    // 添加虚拟按钮（小屏幕设备）
    if (window.innerWidth <= 768) {
        addVirtualButtons();
    }
}

// 添加虚拟按钮
function addVirtualButtons() {
    const controlsContainer = document.createElement('div');
    controlsContainer.id = 'virtual-controls';
    controlsContainer.style.cssText = `
        position: fixed;
        bottom: 20px;
        left: 0;
        right: 0;
        display: flex;
        justify-content: space-around;
        align-items: center;
        pointer-events: none;
    `;
    
    // 方向控制
    const directionsContainer = document.createElement('div');
    directionsContainer.style.cssText = `
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 10px;
        pointer-events: auto;
    `;
    
    // 上
    const upButton = createVirtualButton('↑', () => {
        if (game && !game.gameOver && !game.paused) {
            game.rotatePiece();
        }
    });
    upButton.style.gridColumn = '2';
    directionsContainer.appendChild(upButton);
    
    // 左
    const leftButton = createVirtualButton('←', () => {
        if (game && !game.gameOver && !game.paused) {
            game.movePiece(-1, 0);
        }
    });
    directionsContainer.appendChild(leftButton);
    
    // 下
    const downButton = createVirtualButton('↓', () => {
        if (game && !game.gameOver && !game.paused) {
            game.movePiece(0, 1);
            game.increaseScore(1);
        }
    });
    directionsContainer.appendChild(downButton);
    
    // 右
    const rightButton = createVirtualButton('→', () => {
        if (game && !game.gameOver && !game.paused) {
            game.movePiece(1, 0);
        }
    });
    directionsContainer.appendChild(rightButton);
    
    // 硬下落按钮
    const hardDropButton = createVirtualButton('🔽', () => {
        if (game && !game.gameOver && !game.paused) {
            game.hardDrop();
        }
    });
    hardDropButton.style.cssText += 'font-size: 24px;';
    
    controlsContainer.appendChild(directionsContainer);
    controlsContainer.appendChild(hardDropButton);
    
    document.body.appendChild(controlsContainer);
}

// 创建虚拟按钮
function createVirtualButton(text, onClick) {
    const button = document.createElement('button');
    button.textContent = text;
    button.style.cssText = `
        width: 60px;
        height: 60px;
        border-radius: 50%;
        border: none;
        background-color: rgba(33, 150, 243, 0.8);
        color: white;
        font-size: 20px;
        font-weight: bold;
        box-shadow: 0 4px 10px rgba(0, 0, 0, 0.3);
        cursor: pointer;
        touch-action: manipulation;
    `;
    
    // 添加触摸效果
    button.addEventListener('touchstart', (e) => {
        button.style.backgroundColor = 'rgba(33, 150, 243, 1)';
        button.style.transform = 'scale(0.95)';
        onClick();
        e.preventDefault();
    }, { passive: false });
    
    button.addEventListener('touchend', (e) => {
        button.style.backgroundColor = 'rgba(33, 150, 243, 0.8)';
        button.style.transform = 'scale(1)';
        e.preventDefault();
    }, { passive: false });
    
    // 添加鼠标效果
    button.addEventListener('mousedown', () => {
        button.style.backgroundColor = 'rgba(33, 150, 243, 1)';
        button.style.transform = 'scale(0.95)';
    });
    
    button.addEventListener('mouseup', () => {
        button.style.backgroundColor = 'rgba(33, 150, 243, 0.8)';
        button.style.transform = 'scale(1)';
    });
    
    button.addEventListener('mouseleave', () => {
        button.style.backgroundColor = 'rgba(33, 150, 243, 0.8)';
        button.style.transform = 'scale(1)';
    });
    
    return button;
}

// 响应式处理 - 优化版本
function setupResponsiveDesign() {
    // 使用防抖函数优化窗口调整事件
    const debouncedUpdateCanvasSize = debounce(function() {
        // 使用缓存的DOM引用
        const containerWidth = Math.min(window.innerWidth - 40, 800);
        
        // 根据容器宽度调整方块大小
        let blockSize = Math.floor((containerWidth - 300) / 10);
        blockSize = Math.min(blockSize, 30); // 最大30px
        blockSize = Math.max(blockSize, 15); // 最小15px
        
        // 更新画布大小
        gameCanvas.width = blockSize * 10;
        gameCanvas.height = blockSize * 20;
        nextCanvas.width = blockSize * 4;
        nextCanvas.height = blockSize * 4;
        
        // 如果游戏正在运行，重新绘制
        if (game) {
            game.BLOCK_SIZE = blockSize;
            game.draw();
        }
    }, 100); // 100ms防抖延迟
    
    // 初始调整
    debouncedUpdateCanvasSize();
    
    // 窗口大小改变时调整
    window.addEventListener('resize', debouncedUpdateCanvasSize);
    eventHandlers.set('resize', debouncedUpdateCanvasSize);
}

// 预加载资源
function preloadResources() {
    return new Promise((resolve) => {
        // 这里可以预加载音效、图片等资源
        // 目前游戏主要使用Canvas绘制，不需要额外资源
        setTimeout(resolve, 100);
    });
}

// 显示加载屏幕
function showLoadingScreen() {
    const loadingScreen = document.createElement('div');
    loadingScreen.id = 'loading-screen';
    loadingScreen.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background-color: #f0f0f0;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        z-index: 9999;
        transition: opacity 0.5s ease;
    `;
    
    const loadingText = document.createElement('h2');
    loadingText.textContent = '加载中...';
    loadingText.style.color = '#333';
    
    const loadingBar = document.createElement('div');
    loadingBar.style.cssText = `
        width: 200px;
        height: 10px;
        background-color: #ddd;
        border-radius: 5px;
        margin-top: 20px;
        overflow: hidden;
    `;
    
    const loadingProgress = document.createElement('div');
    loadingProgress.style.cssText = `
        height: 100%;
        width: 0;
        background-color: #4CAF50;
        transition: width 0.3s ease;
    `;
    
    loadingBar.appendChild(loadingProgress);
    loadingScreen.appendChild(loadingText);
    loadingScreen.appendChild(loadingBar);
    
    document.body.appendChild(loadingScreen);
    
    // 模拟加载进度
    let progress = 0;
    const interval = setInterval(() => {
        progress += 5;
        loadingProgress.style.width = `${progress}%`;
        
        if (progress >= 100) {
            clearInterval(interval);
            // 加载完成后隐藏加载屏幕
            setTimeout(() => {
                loadingScreen.style.opacity = '0';
                setTimeout(() => {
                    loadingScreen.remove();
                }, 500);
            }, 500);
        }
    }, 100);
}

// 游戏主入口
async function main() {
    // 显示加载屏幕
    showLoadingScreen();
    
    // 预加载资源
    await preloadResources();
    
    // 设置响应式设计
    setupResponsiveDesign();
    
    // 设置键盘快捷键
    setupKeyboardShortcuts();
    
    // 设置触摸控制
    setupTouchControls();
    
    // 初始化游戏
    initGame();
}

// 当DOM加载完成后启动游戏
window.addEventListener('DOMContentLoaded', main);