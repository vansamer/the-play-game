// 定义俄罗斯方块的形状和颜色 - 优化版：使用常量数组提高访问性能
const TETROMINOS = Object.freeze({
    I: {
        shape: Object.freeze([
            Object.freeze([0, 0, 0, 0]),
            Object.freeze([1, 1, 1, 1]),
            Object.freeze([0, 0, 0, 0]),
            Object.freeze([0, 0, 0, 0])
        ]),
        color: '#00FFFF' // 青色
    },
    J: {
        shape: Object.freeze([
            Object.freeze([1, 0, 0]),
            Object.freeze([1, 1, 1]),
            Object.freeze([0, 0, 0])
        ]),
        color: '#0000FF' // 蓝色
    },
    L: {
        shape: Object.freeze([
            Object.freeze([0, 0, 1]),
            Object.freeze([1, 1, 1]),
            Object.freeze([0, 0, 0])
        ]),
        color: '#FF7F00' // 橙色
    },
    O: {
        shape: Object.freeze([
            Object.freeze([1, 1]),
            Object.freeze([1, 1])
        ]),
        color: '#FFFF00' // 黄色
    },
    S: {
        shape: Object.freeze([
            Object.freeze([0, 1, 1]),
            Object.freeze([1, 1, 0]),
            Object.freeze([0, 0, 0])
        ]),
        color: '#00FF00' // 绿色
    },
    T: {
        shape: Object.freeze([
            Object.freeze([0, 1, 0]),
            Object.freeze([1, 1, 1]),
            Object.freeze([0, 0, 0])
        ]),
        color: '#800080' // 紫色
    },
    Z: {
        shape: Object.freeze([
            Object.freeze([1, 1, 0]),
            Object.freeze([0, 1, 1]),
            Object.freeze([0, 0, 0])
        ]),
        color: '#FF0000' // 红色
    }
});

// 性能优化：缓存方块键数组
const TETROMINO_KEYS = Object.keys(TETROMINOS);

// 性能优化：常量定义
const IS_SPECIAL = 'SPECIAL';
const SPECIAL_BRICK_PROBABILITY = 0.1; // 10%概率生成特殊砖块

// 获取随机方块 - 优化版：使用缓存的键数组，避免重复计算
function getRandomTetromino() {
    // 使用缓存的键数组，避免每次都调用Object.keys
    const randomKey = TETROMINO_KEYS[Math.floor(Math.random() * TETROMINO_KEYS.length)];
    const tetromino = TETROMINOS[randomKey];
    
    // 创建形状副本 - 优化：使用更高效的复制方法
    const shape = tetromino.shape.map(row => [...row]);
    
    // 10%的概率在方块中生成一个特殊砖块
    if (Math.random() < SPECIAL_BRICK_PROBABILITY) {
        // 找出所有非空的砖块位置 - 优化：减少临时对象创建
        let activeCount = 0;
        const positions = [];
        
        for (let i = 0; i < shape.length; i++) {
            for (let j = 0; j < shape[i].length; j++) {
                if (shape[i][j]) {
                    positions[activeCount++] = {row: i, col: j};
                }
            }
        }
        
        // 随机选择一个位置作为特殊砖块
        if (activeCount > 0) {
            const randomIndex = Math.floor(Math.random() * activeCount);
            const pos = positions[randomIndex];
            
            // 标记这个位置有特殊砖块
            shape[pos.row][pos.col] = IS_SPECIAL;
        }
    }
    
    return {
        type: randomKey,
        shape: shape,
        color: tetromino.color,
        x: 3, // 初始水平位置
        y: 0  // 初始垂直位置
    };
}

// 旋转方块（逆时针旋转90度） - 优化版：优化旋转算法，保持特殊砖块标记
function rotateTetromino(tetromino) {
    const shape = tetromino.shape;
    const size = shape.length;
    
    // 优化：预先创建结果数组，避免使用map和fill
    const rotated = new Array(size);
    for (let i = 0; i < size; i++) {
        rotated[i] = new Array(size);
    }
    
    // 旋转算法优化：直接计算旋转位置
    for (let i = 0; i < size; i++) {
        for (let j = 0; j < size; j++) {
            // 保持特殊砖块标记不变
            const value = shape[i][j];
            rotated[size - 1 - j][i] = value;
        }
    }
    
    // 优化：避免使用展开运算符创建新对象
    return {
        type: tetromino.type,
        shape: rotated,
        color: tetromino.color,
        x: tetromino.x,
        y: tetromino.y
    };
}

// 检查方块是否与游戏区域碰撞 - 优化版：减少属性解构，优化边界检查
function checkCollision(tetromino, board, offsetX = 0, offsetY = 0) {
    // 性能优化：减少解构操作，直接访问属性
    const shape = tetromino.shape;
    const x = tetromino.x;
    const y = tetromino.y;
    
    // 缓存游戏板尺寸，避免重复计算
    const boardHeight = board.length;
    const boardWidth = board[0].length;
    
    // 快速边界检查优化：先检查整体范围
    const shapeHeight = shape.length;
    const shapeWidth = shape[0].length;
    
    // 如果方块完全在游戏板上方，不检查碰撞
    if (y + offsetY + shapeHeight <= 0) {
        return false;
    }
    
    // 实际碰撞检查
    for (let row = 0; row < shapeHeight; row++) {
        for (let col = 0; col < shapeWidth; col++) {
            // 性能优化：使用常量进行比较
            const cellValue = shape[row][col];
            if (cellValue === 1 || cellValue === IS_SPECIAL) {
                const newX = x + col + offsetX;
                const newY = y + row + offsetY;
                
                // 边界检查优化：先检查x轴再检查y轴
                if (newX < 0 || newX >= boardWidth) {
                    return true;
                }
                
                // 如果y为负，不需要检查与已固定方块的碰撞
                if (newY < 0) continue;
                
                if (newY >= boardHeight) {
                    return true;
                }
                
                // 检查是否与已固定的方块重叠
                if (board[newY][newX]) {
                    return true;
                }
            }
        }
    }
    
    return false;
}

// 将方块固定到游戏区域 - 优化版：优化数组创建和边界检查
function mergeTetromino(tetromino, board) {
    // 优化：使用更高效的方式创建新数组
    const newBoard = [];
    for (let i = 0; i < board.length; i++) {
        newBoard[i] = [...board[i]];
    }
    
    const shape = tetromino.shape;
    const x = tetromino.x;
    const y = tetromino.y;
    const color = tetromino.color;
    
    // 缓存游戏板尺寸
    const boardHeight = newBoard.length;
    const boardWidth = newBoard[0].length;
    
    // 快速检查：如果方块完全在游戏板上方，直接返回原游戏板
    if (y >= boardHeight) {
        return newBoard;
    }
    
    for (let row = 0; row < shape.length; row++) {
        for (let col = 0; col < shape[row].length; col++) {
            // 使用常量进行比较
            const cellValue = shape[row][col];
            if (cellValue === 1 || cellValue === IS_SPECIAL) {
                const boardY = y + row;
                const boardX = x + col;
                
                // 边界检查优化
                if (boardY >= 0 && boardY < boardHeight && boardX >= 0 && boardX < boardWidth) {
                    // 如果是特殊砖块，我们会在Game类的lockPiece方法中处理
                    newBoard[boardY][boardX] = color;
                }
            }
        }
    }
    
    return newBoard;
}

// 清除完整的行并让剩余方块下落 - 优化版：优化数组操作，减少unshift使用
function clearLines(board) {
    let linesCleared = 0;
    const boardHeight = board.length;
    const boardWidth = board[0].length;
    
    // 预先分配结果数组，大小为原数组大小
    const newBoard = new Array(boardHeight);
    
    // 从底部向上遍历，跳过已填满的行
    let newRowIndex = boardHeight - 1;
    
    for (let row = boardHeight - 1; row >= 0; row--) {
        // 检查行是否完全填满 - 优化：使用for循环替代every，性能更好
        let isLineComplete = true;
        const currentRow = board[row];
        
        for (let col = 0; col < boardWidth; col++) {
            if (currentRow[col] === 0) {
                isLineComplete = false;
                break; // 提前退出循环
            }
        }
        
        if (isLineComplete) {
            linesCleared++;
            // 跳过这一行，不添加到newBoard
        } else {
            // 行未完全填满，复制到新位置
            newBoard[newRowIndex--] = [...currentRow];
        }
    }
    
    // 在顶部添加空行 - 优化：避免使用unshift，直接填充顶部位置
    for (let i = 0; i < linesCleared; i++) {
        // 创建空行数组
        const emptyRow = new Array(boardWidth);
        // 使用填充代替循环
        for (let j = 0; j < boardWidth; j++) {
            emptyRow[j] = 0;
        }
        newBoard[i] = emptyRow;
    }
    
    return { board: newBoard, linesCleared };
}

// 计算消行得分
function calculateScore(linesCleared, level) {
    const linePoints = {
        1: 10,
        2: 30,
        3: 60,
        4: 100
    };
    return (linePoints[linesCleared] || 0) * level;
}

// 获取所有完全填满的行的索引
function getCompleteRows(board) {
    const completeRows = [];
    
    for (let row = 0; row < board.length; row++) {
        // 检查行是否完全填满（每个单元格都不是0）
        const isLineComplete = board[row].every(cell => cell !== 0);
        
        if (isLineComplete) {
            completeRows.push(row);
        }
    }
    
    return completeRows;
}

// 导出函数供其他模块使用
window.Tetromino = {
    getRandomTetromino,
    rotateTetromino,
    checkCollision,
    mergeTetromino,
    clearLines,
    calculateScore,
    getCompleteRows
};