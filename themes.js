// 游戏主题系统
const Themes = {
    // 主题定义
    themes: {
        // 经典主题
        classic: {
            name: '经典',
            colors: {
                background: '#f0f0f0',
                text: '#333333',
                primary: '#4CAF50',
                secondary: '#2196F3',
                accent: '#FF9800',
                canvasBackground: '#000000',
                blockOutline: '#333333',
                tetromino: {
                    I: '#00FFFF', // 青色
                    J: '#0000FF', // 蓝色
                    L: '#FF7F00', // 橙色
                    O: '#FFFF00', // 黄色
                    S: '#00FF00', // 绿色
                    T: '#800080', // 紫色
                    Z: '#FF0000'  // 红色
                }
            },
            css: `
                body.theme-classic {
                    background-color: #f0f0f0;
                }
                body.theme-classic h1 {
                    color: #333333;
                }
                body.theme-classic .menu,
                body.theme-classic .next-piece,
                body.theme-classic .score-section,
                body.theme-classic .powerups,
                body.theme-classic .game-over {
                    background-color: white;
                    color: #333333;
                }
                body.theme-classic .score-section h3,
                body.theme-classic .next-piece h3,
                body.theme-classic .powerups h3 {
                    color: #333333;
                }
                body.theme-classic #next-canvas {
                    background-color: #f8f8f8;
                    border-color: #cccccc;
                }
                body.theme-classic #game-canvas {
                    border-color: #333333;
                }
                body.theme-classic .mode-btn {
                    background-color: #4CAF50;
                }
                body.theme-classic .mode-btn:hover {
                    background-color: #45a049;
                }
                body.theme-classic .control-btn {
                    background-color: #2196F3;
                }
                body.theme-classic .control-btn:hover {
                    background-color: #1976D2;
                }
                body.theme-classic .score-item p {
                    color: #4CAF50;
                }
                body.theme-classic .powerup {
                    background-color: #FF9800;
                }
                body.theme-classic .powerup:hover {
                    background-color: #e68900;
                }
                body.theme-classic .game-over h2 {
                    color: #f44336;
                }
                body.theme-classic .game-over span {
                    color: #4CAF50;
                }
            `
        },
        
        // 暗黑主题
        dark: {
            name: '暗黑',
            colors: {
                background: '#2c3e50',
                text: '#ecf0f1',
                primary: '#3498db',
                secondary: '#2ecc71',
                accent: '#e74c3c',
                canvasBackground: '#1a1a1a',
                blockOutline: '#ffffff',
                tetromino: {
                    I: '#00CCCC', // 青色
                    J: '#0066CC', // 蓝色
                    L: '#CC6600', // 橙色
                    O: '#CCCC00', // 黄色
                    S: '#00CC66', // 绿色
                    T: '#6600CC', // 紫色
                    Z: '#CC0000'  // 红色
                }
            },
            css: `
                body.theme-dark {
                    background-color: #2c3e50;
                }
                body.theme-dark h1 {
                    color: #ecf0f1;
                }
                body.theme-dark .menu,
                body.theme-dark .next-piece,
                body.theme-dark .score-section,
                body.theme-dark .powerups,
                body.theme-dark .game-over {
                    background-color: #34495e;
                    color: #ecf0f1;
                    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.3);
                }
                body.theme-dark .score-section h3,
                body.theme-dark .next-piece h3,
                body.theme-dark .powerups h3 {
                    color: #ecf0f1;
                }
                body.theme-dark #next-canvas {
                    background-color: #2c3e50;
                    border-color: #7f8c8d;
                }
                body.theme-dark #game-canvas {
                    background-color: #1a1a1a;
                    border-color: #ecf0f1;
                }
                body.theme-dark .mode-btn {
                    background-color: #3498db;
                }
                body.theme-dark .mode-btn:hover {
                    background-color: #2980b9;
                }
                body.theme-dark .control-btn {
                    background-color: #2ecc71;
                }
                body.theme-dark .control-btn:hover {
                    background-color: #27ae60;
                }
                body.theme-dark .score-item p {
                    color: #3498db;
                }
                body.theme-dark .powerup {
                    background-color: #e74c3c;
                }
                body.theme-dark .powerup:hover {
                    background-color: #c0392b;
                }
                body.theme-dark .game-over h2 {
                    color: #e74c3c;
                }
                body.theme-dark .game-over span {
                    color: #2ecc71;
                }
            `
        },
        
        // 柔和主题
        pastel: {
            name: '柔和',
            colors: {
                background: '#f9f7f7',
                text: '#6a6a6a',
                primary: '#a8d8ea',
                secondary: '#aa96da',
                accent: '#fcbad3',
                canvasBackground: '#ffffff',
                blockOutline: '#d9d9d9',
                tetromino: {
                    I: '#a8d8ea', // 浅蓝色
                    J: '#aa96da', // 淡紫色
                    L: '#fcbad3', // 淡粉色
                    O: '#ffffd2', // 淡黄色
                    S: '#b5ead7', // 淡绿色
                    T: '#c7ceea', // 淡蓝紫色
                    Z: '#ffdac1'  // 淡橙色
                }
            },
            css: `
                body.theme-pastel {
                    background-color: #f9f7f7;
                }
                body.theme-pastel h1 {
                    color: #6a6a6a;
                }
                body.theme-pastel .menu,
                body.theme-pastel .next-piece,
                body.theme-pastel .score-section,
                body.theme-pastel .powerups,
                body.theme-pastel .game-over {
                    background-color: #ffffff;
                    color: #6a6a6a;
                    border: 1px solid #e0e0e0;
                    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
                }
                body.theme-pastel .score-section h3,
                body.theme-pastel .next-piece h3,
                body.theme-pastel .powerups h3 {
                    color: #6a6a6a;
                }
                body.theme-pastel #next-canvas {
                    background-color: #f9f7f7;
                    border-color: #e0e0e0;
                }
                body.theme-pastel #game-canvas {
                    background-color: #ffffff;
                    border-color: #d9d9d9;
                }
                body.theme-pastel .mode-btn {
                    background-color: #a8d8ea;
                    color: #6a6a6a;
                }
                body.theme-pastel .mode-btn:hover {
                    background-color: #98c8da;
                    color: #5a5a5a;
                }
                body.theme-pastel .control-btn {
                    background-color: #aa96da;
                    color: #ffffff;
                }
                body.theme-pastel .control-btn:hover {
                    background-color: #9a86ca;
                }
                body.theme-pastel .score-item p {
                    color: #aa96da;
                }
                body.theme-pastel .powerup {
                    background-color: #fcbad3;
                    color: #6a6a6a;
                }
                body.theme-pastel .powerup:hover {
                    background-color: #eb9ac3;
                }
                body.theme-pastel .game-over h2 {
                    color: #fcbad3;
                }
                body.theme-pastel .game-over span {
                    color: #aa96da;
                }
            `
        },
        
        // 霓虹主题
        neon: {
            name: '霓虹',
            colors: {
                background: '#000000',
                text: '#00ff00',
                primary: '#ff00ff',
                secondary: '#00ffff',
                accent: '#ffff00',
                canvasBackground: '#000000',
                blockOutline: '#ffffff',
                tetromino: {
                    I: '#00ffff', // 青色霓虹
                    J: '#ff00ff', // 粉色霓虹
                    L: '#ffff00', // 黄色霓虹
                    O: '#00ff00', // 绿色霓虹
                    S: '#ff6600', // 橙色霓虹
                    T: '#6600ff', // 紫色霓虹
                    Z: '#ff0000'  // 红色霓虹
                }
            },
            css: `
                body.theme-neon {
                    background-color: #000000;
                    background-image: 
                        radial-gradient(circle at 25% 25%, rgba(255, 0, 255, 0.1) 0%, transparent 50%),
                        radial-gradient(circle at 75% 75%, rgba(0, 255, 255, 0.1) 0%, transparent 50%);
                }
                body.theme-neon h1 {
                    color: #00ff00;
                    text-shadow: 0 0 10px #00ff00, 0 0 20px #00ff00;
                    animation: neonPulse 2s infinite;
                }
                body.theme-neon .menu,
                body.theme-neon .next-piece,
                body.theme-neon .score-section,
                body.theme-neon .powerups,
                body.theme-neon .game-over {
                    background-color: rgba(0, 0, 0, 0.8);
                    color: #ffffff;
                    border: 1px solid #ff00ff;
                    box-shadow: 0 0 20px rgba(255, 0, 255, 0.3);
                }
                body.theme-neon .score-section h3,
                body.theme-neon .next-piece h3,
                body.theme-neon .powerups h3 {
                    color: #00ffff;
                    text-shadow: 0 0 5px #00ffff;
                }
                body.theme-neon #next-canvas {
                    background-color: #000000;
                    border-color: #00ffff;
                    box-shadow: 0 0 10px rgba(0, 255, 255, 0.5);
                }
                body.theme-neon #game-canvas {
                    background-color: #000000;
                    border-color: #ff00ff;
                    box-shadow: 0 0 20px rgba(255, 0, 255, 0.5);
                }
                body.theme-neon .mode-btn {
                    background-color: #ff00ff;
                    color: #000000;
                    font-weight: bold;
                    box-shadow: 0 0 10px #ff00ff;
                }
                body.theme-neon .mode-btn:hover {
                    background-color: #ff55ff;
                    box-shadow: 0 0 15px #ff55ff;
                }
                body.theme-neon .control-btn {
                    background-color: #00ffff;
                    color: #000000;
                    font-weight: bold;
                    box-shadow: 0 0 10px #00ffff;
                }
                body.theme-neon .control-btn:hover {
                    background-color: #55ffff;
                    box-shadow: 0 0 15px #55ffff;
                }
                body.theme-neon .score-item p {
                    color: #ffff00;
                    text-shadow: 0 0 10px #ffff00;
                }
                body.theme-neon .powerup {
                    background-color: #ff0000;
                    color: #ffffff;
                    box-shadow: 0 0 10px #ff0000;
                }
                body.theme-neon .powerup:hover {
                    background-color: #ff5555;
                    box-shadow: 0 0 15px #ff5555;
                }
                body.theme-neon .game-over h2 {
                    color: #ff0000;
                    text-shadow: 0 0 10px #ff0000;
                }
                body.theme-neon .game-over span {
                    color: #00ff00;
                    text-shadow: 0 0 10px #00ff00;
                }
                
                @keyframes neonPulse {
                    0% { text-shadow: 0 0 10px #00ff00, 0 0 20px #00ff00; }
                    50% { text-shadow: 0 0 20px #00ff00, 0 0 30px #00ff00, 0 0 40px #00ff00; }
                    100% { text-shadow: 0 0 10px #00ff00, 0 0 20px #00ff00; }
                }
            `
        }
    },
    
    // 当前激活的主题
    currentTheme: 'classic',
    
    // 主题样式元素
    styleElement: null,
    
    // 初始化主题系统
    init: function() {
        // 从本地存储加载保存的主题
        const savedTheme = localStorage.getItem('tetrisTheme');
        if (savedTheme && this.themes[savedTheme]) {
            this.currentTheme = savedTheme;
        }
        
        // 创建样式元素
        this.styleElement = document.createElement('style');
        document.head.appendChild(this.styleElement);
        
        // 应用当前主题
        this.applyTheme(this.currentTheme);
    },
    
    // 应用主题
    applyTheme: function(themeName) {
        if (!this.themes[themeName]) {
            console.error('未知主题:', themeName);
            return;
        }
        
        // 移除之前的主题类
        document.body.classList.remove(...Object.keys(this.themes).map(theme => `theme-${theme}`));
        
        // 应用新的主题类
        document.body.classList.add(`theme-${themeName}`);
        
        // 应用主题CSS
        this.styleElement.textContent = this.themes[themeName].css;
        
        // 更新当前主题
        this.currentTheme = themeName;
        
        // 保存到本地存储
        localStorage.setItem('tetrisTheme', themeName);
        
        // 如果游戏已初始化，更新方块颜色
        if (window.game) {
            this.updateTetrominoColors(themeName);
        }
    },
    
    // 更新方块颜色
    updateTetrominoColors: function(themeName) {
        const theme = this.themes[themeName];
        if (theme) {
            // 这里可以更新游戏中的方块颜色
            // 由于方块是在游戏运行时生成的，主要通过CSS主题来影响视觉效果
        }
    },
    
    // 获取当前主题
    getCurrentTheme: function() {
        return this.currentTheme;
    },
    
    // 获取所有主题
    getAllThemes: function() {
        return Object.keys(this.themes).map(themeName => ({
            name: this.themes[themeName].name,
            value: themeName
        }));
    },
    
    // 获取当前主题的颜色配置
    getCurrentThemeColors: function() {
        return this.themes[this.currentTheme].colors;
    },
    
    // 动态切换主题并添加过渡效果
    switchTheme: function(themeName) {
        // 添加过渡类
        document.body.classList.add('theme-transition');
        
        // 延迟应用主题以触发过渡
        setTimeout(() => {
            this.applyTheme(themeName);
            
            // 主题切换后移除过渡类
            setTimeout(() => {
                document.body.classList.remove('theme-transition');
            }, 300);
        }, 50);
    }
};

// 添加主题过渡CSS
const transitionCSS = `
    .theme-transition {
        transition: background-color 0.3s ease, color 0.3s ease;
    }
    
    .theme-transition .menu,
    .theme-transition .next-piece,
    .theme-transition .score-section,
    .theme-transition .powerups,
    .theme-transition .game-over {
        transition: background-color 0.3s ease, color 0.3s ease, box-shadow 0.3s ease, border-color 0.3s ease;
    }
    
    .theme-transition #next-canvas,
    .theme-transition #game-canvas {
        transition: background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease;
    }
    
    .theme-transition .mode-btn,
    .theme-transition .control-btn,
    .theme-transition .powerup {
        transition: background-color 0.3s ease, color 0.3s ease, box-shadow 0.3s ease;
    }
`;

// 导出主题系统
window.Themes = Themes;

// 初始化时添加过渡CSS
const style = document.createElement('style');
style.textContent = transitionCSS;
document.head.appendChild(style);