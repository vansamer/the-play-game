// 音频管理器类
class AudioManager {
    constructor() {
        // 创建音频上下文
        this.audioContext = null;
        // 音量控制
        this.volume = 0.5;
        this.muted = false;
        // 背景音乐相关
        this.backgroundMusicActive = false;
        this.backgroundMusicVolume = 0.2;
        this.backgroundMusicLoop = null;
        this.musicNotes = [
            // 复古风格的背景音乐音符序列
            [330, 0.3], [392, 0.3], [330, 0.3], [294, 0.3], // C5, G5, C5, B4
            [330, 0.3], [392, 0.3], [330, 0.3], [262, 0.3], // C5, G5, C5, C4
            [330, 0.3], [392, 0.3], [330, 0.3], [294, 0.3], // C5, G5, C5, B4
            [330, 0.3], [392, 0.3], [330, 0.3], [262, 0.3], // C5, G5, C5, C4
            [330, 0.3], [392, 0.3], [330, 0.3], [294, 0.3], // C5, G5, C5, B4
            [330, 0.3], [392, 0.3], [330, 0.3], [262, 0.3], // C5, G5, C5, C4
            [330, 0.3], [349.2, 0.3], [392, 0.3], [440, 0.3], // C5, D5, G5, A5
            [392, 0.3], [349.2, 0.3], [330, 0.3], [294, 0.3]  // G5, D5, C5, B4
        ];
        this.bassNotes = [
            // 低音序列，提供节奏感
            [131, 0.6], [131, 0.6], [131, 0.6], [131, 0.6], // C3 持续低音
            [147, 0.6], [147, 0.6], [147, 0.6], [147, 0.6], // D3
            [165, 0.6], [165, 0.6], [165, 0.6], [165, 0.6], // E3
            [196, 0.6], [196, 0.6], [196, 0.6], [196, 0.6]  // G3
        ];
        // 初始化
        this.initAudioContext();
    }

    // 初始化音频上下文
    initAudioContext() {
        try {
            // 创建Web Audio API上下文
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.warn('Web Audio API不受支持，音效将无法播放:', e);
        }
    }

    // 设置音效音量
    setVolume(volume) {
        this.volume = Math.max(0, Math.min(1, volume));
    }
    
    // 设置背景音乐音量
    setBackgroundMusicVolume(volume) {
        this.backgroundMusicVolume = Math.max(0, Math.min(1, volume));
    }
    
    // 获取背景音乐音量
    getBackgroundMusicVolume() {
        return this.backgroundMusicVolume;
    }

    // 切换静音状态
    toggleMute() {
        this.muted = !this.muted;
        // 如果静音，暂停背景音乐
        if (this.muted && this.backgroundMusicActive) {
            this.stopBackgroundMusic();
        } else if (!this.muted && this.backgroundMusicLoop && !this.backgroundMusicActive) {
            // 如果取消静音且之前有背景音乐在播放，重新开始
            this.startBackgroundMusic();
        }
        return this.muted;
    }

    // 设置静音状态
    setMuted(muted) {
        this.muted = muted;
        // 如果静音，暂停背景音乐
        if (this.muted && this.backgroundMusicActive) {
            this.stopBackgroundMusic();
        } else if (!this.muted && this.backgroundMusicLoop && !this.backgroundMusicActive) {
            // 如果取消静音且之前有背景音乐在播放，重新开始
            this.startBackgroundMusic();
        }
    }

    // 获取静音状态
    isMuted() {
        return this.muted;
    }
    
    // 切换背景音乐
    toggleBackgroundMusic() {
        if (this.backgroundMusicActive) {
            this.stopBackgroundMusic();
        } else {
            this.startBackgroundMusic();
        }
        return this.backgroundMusicActive;
    }
    
    // 设置背景音乐状态
    setBackgroundMusic(active) {
        if (active && !this.backgroundMusicActive) {
            this.startBackgroundMusic();
        } else if (!active && this.backgroundMusicActive) {
            this.stopBackgroundMusic();
        }
    }
    
    // 获取背景音乐状态
    isBackgroundMusicActive() {
        return this.backgroundMusicActive;
    }

    // 获取音量
    getVolume() {
        return this.volume;
    }

    // 播放单个音调
    playTone(frequency, duration = 0.1, volume = 0.3, type = 'sine') {
        if (!this.audioContext || this.muted) return;

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        // 连接节点
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        // 设置音量
        const finalVolume = volume * this.volume;
        gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
        gainNode.gain.linearRampToValueAtTime(finalVolume, this.audioContext.currentTime + 0.01);
        gainNode.gain.linearRampToValueAtTime(0, this.audioContext.currentTime + duration);

        // 设置频率和类型
        oscillator.frequency.value = frequency;
        oscillator.type = type;

        // 播放并在结束时停止
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + duration);
    }

    // 播放音调序列（用于复杂音效）
    playToneSequence(notes, interval = 0.05) {
        if (!this.audioContext || this.muted) return;

        notes.forEach((note, index) => {
            const [frequency, duration, volume = 0.3, type = 'sine'] = note;
            const startTime = this.audioContext.currentTime + (index * interval);
            
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            const finalVolume = volume * this.volume;
            gainNode.gain.setValueAtTime(0, startTime);
            gainNode.gain.linearRampToValueAtTime(finalVolume, startTime + 0.01);
            gainNode.gain.linearRampToValueAtTime(0, startTime + duration);

            oscillator.frequency.value = frequency;
            oscillator.type = type;

            oscillator.start(startTime);
            oscillator.stop(startTime + duration);
        });
    }

    // 播放音效
    playSound(soundName) {
        // 兼容原始API调用
        switch(soundName) {
            case 'move': this.playMove(); break;
            case 'rotate': this.playRotate(); break;
            case 'drop': this.playDrop(); break;
            case 'hardDrop': this.playHardDrop(); break;
            case 'lineClear': this.playLineClear(); break;
            case 'gameOver': this.playGameOver(); break;
            case 'levelUp': this.playLevelUp(); break;
            case 'powerUp': this.playPowerup(); break;
            case 'combo': this.playCombo(1); break;
        }
    }

    // 播放移动音效
    playMove() {
        this.playTone(330, 0.05, 0.2, 'sine');
    }

    // 播放旋转音效
    playRotate() {
        this.playTone(440, 0.07, 0.25, 'square');
    }

    // 播放下落音效
    playDrop() {
        this.playTone(220, 0.1, 0.2, 'triangle');
    }

    // 播放硬下落音效
    playHardDrop(dropDistance = 1) {
        // 根据下落距离调整音效
        if (dropDistance <= 1) {
            this.playTone(220, 0.1, 0.2);
        } else if (dropDistance <= 5) {
            // 短距离硬下落
            this.playToneSequence([
                [220, 0.05, 0.3],
                [165, 0.1, 0.4]
            ], 0.03);
        } else {
            // 长距离硬下落 - 创建连续的下降音调
            const notes = [];
            const baseFreq = 330;
            const steps = Math.min(dropDistance, 10);
            
            for (let i = 0; i < steps; i++) {
                notes.push([baseFreq - (i * 20), 0.03, 0.2]);
            }
            
            this.playToneSequence(notes, 0.02);
            
            // 添加结束音
            setTimeout(() => {
                this.playTone(110, 0.15, 0.5, 'sawtooth');
            }, steps * 20);
        }
    }

    // 播放行清除音效
    playLineClear(linesCleared = 1) {
        // 根据清除的行数调整音效
        const baseFrequency = 660;
        const interval = 0.08;
        
        const notes = [];
        for (let i = 0; i < Math.min(linesCleared, 4); i++) {
            // 创建上升的音调序列
            const type = i === linesCleared - 1 ? 'square' : 'sine'; // 最后一个音使用方波
            notes.push([baseFrequency + (i * 110), 0.1, 0.3 + (i * 0.1), type]);
        }
        
        this.playToneSequence(notes, interval);
    }

    // 播放游戏结束音效
    playGameOver() {
        // 下降的音调序列表示游戏结束
        const notes = [
            [330, 0.2, 0.3, 'sine'],
            [294, 0.2, 0.3, 'sine'],
            [262, 0.3, 0.3, 'sine']
        ];
        
        this.playToneSequence(notes, 0.1);
    }

    // 播放升级音效
    playLevelUp(level = 1) {
        // 根据等级调整音效复杂度
        const notes = [
            [523, 0.1, 0.3, 'sine'],
            [659, 0.1, 0.3, 'sine'],
            [784, 0.2, 0.4, 'square']
        ];
        
        // 对于较高等级，添加额外的音符
        if (level > 5) {
            notes.push([1047, 0.2, 0.4, 'square']);
        }
        
        this.playToneSequence(notes, 0.08);
    }

    // 播放道具音效
    playPowerup(type = 'default') {
        // 根据道具类型播放不同音效
        switch (type) {
            case 'bomb':
                this.playTone(110, 0.2, 0.4, 'sawtooth');
                break;
            case 'scoreBoost':
                this.playToneSequence([
                    [659, 0.1, 0.3, 'sine'],
                    [784, 0.1, 0.3, 'sine'],
                    [1047, 0.15, 0.4, 'square']
                ], 0.05);
                break;
            case 'slow':
                this.playTone(330, 0.3, 0.2, 'triangle');
                break;
            case 'extraLife':
                this.playToneSequence([
                    [523, 0.1, 0.3, 'sine'],
                    [659, 0.1, 0.3, 'sine'],
                    [784, 0.1, 0.3, 'sine'],
                    [1047, 0.2, 0.4, 'square']
                ], 0.05);
                break;
            default:
                this.playTone(523, 0.15, 0.3, 'sine');
        }
    }

    // 播放连击音效
    playCombo(multiplier = 1) {
        // 根据连击倍数调整音效
        const baseFrequency = 659;
        const notes = [];
        
        // 创建上升的音调序列
        for (let i = 0; i < Math.min(Math.floor(multiplier), 5); i++) {
            notes.push([baseFrequency + (i * 100), 0.1, 0.3 + (i * 0.05), i % 2 === 0 ? 'sine' : 'square']);
        }
        
        this.playToneSequence(notes, 0.07);
    }
    
    // 播放游戏开始音效
    playGameStart() {
        const notes = [
            [523, 0.1, 0.3, 'sine'],
            [659, 0.1, 0.3, 'sine'],
            [784, 0.15, 0.4, 'square']
        ];
        
        this.playToneSequence(notes, 0.08);
    }
    
    // 播放暂停音效
    playPause() {
        this.playTone(330, 0.15, 0.3, 'triangle');
    }
    
    // 播放恢复音效
    playResume() {
        this.playTone(440, 0.15, 0.3, 'triangle');
    }
    
    // 播放额外生命音效
    playExtraLife() {
        this.playToneSequence([
            [440, 0.1, 0.3, 'sine'],
            [523, 0.1, 0.3, 'sine'],
            [659, 0.2, 0.4, 'square']
        ], 0.05);
    }
    
    // 播放高分音效
    playHighScore() {
        const notes = [
            [523, 0.1, 0.3, 'sine'],
            [659, 0.1, 0.3, 'sine'],
            [784, 0.1, 0.3, 'sine'],
            [1047, 0.1, 0.4, 'square'],
            [1319, 0.2, 0.5, 'square']
        ];
        
        this.playToneSequence(notes, 0.06);
    }

    // 开始播放背景音乐
    startBackgroundMusic() {
        if (!this.audioContext || this.muted) return;
        
        // 先停止现有的背景音乐
        this.stopBackgroundMusic();
        
        this.backgroundMusicActive = true;
        
        // 播放背景音乐循环
        const playMusicLoop = () => {
            if (!this.backgroundMusicActive || this.muted) return;
            
            // 播放高音部分
            this.musicNotes.forEach((note, index) => {
                const [frequency, duration] = note;
                const startTime = this.audioContext.currentTime + (index * duration * 0.8); // 稍微重叠以保持流畅
                this.playBackgroundTone(frequency, duration, 0.2, 'square', startTime);
            });
            
            // 播放低音部分（节奏）
            this.bassNotes.forEach((note, index) => {
                const [frequency, duration] = note;
                const startTime = this.audioContext.currentTime + (index * duration * 0.8);
                this.playBackgroundTone(frequency, duration, 0.3, 'sawtooth', startTime);
            });
            
            // 计算循环间隔
            const totalDuration = Math.max(this.musicNotes.length, this.bassNotes.length) * 0.3 * 0.8;
            
            // 安排下一个循环
            this.backgroundMusicLoop = setTimeout(playMusicLoop, totalDuration * 1000 * 0.9); // 稍微提前开始以保持连续性
        };
        
        // 开始第一个循环
        playMusicLoop();
    }
    
    // 停止播放背景音乐
    stopBackgroundMusic() {
        if (this.backgroundMusicLoop) {
            clearTimeout(this.backgroundMusicLoop);
            this.backgroundMusicLoop = null;
        }
        this.backgroundMusicActive = false;
    }
    
    // 播放背景音乐音调
    playBackgroundTone(frequency, duration = 0.3, volume = 0.3, type = 'square', startTime = 0) {
        if (!this.audioContext || this.muted) return;

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        // 连接节点
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        // 设置音量（使用背景音乐专用音量）
        const finalVolume = volume * this.backgroundMusicVolume;
        gainNode.gain.setValueAtTime(0, startTime);
        gainNode.gain.linearRampToValueAtTime(finalVolume, startTime + 0.01);
        gainNode.gain.linearRampToValueAtTime(0, startTime + duration);

        // 设置频率和类型
        oscillator.frequency.value = frequency;
        oscillator.type = type;

        // 播放并在结束时停止
        oscillator.start(startTime);
        oscillator.stop(startTime + duration);
    }
    
    // 恢复音频上下文（处理浏览器自动暂停策略）
    resumeContext() {
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume();
            // 如果恢复上下文时背景音乐应该播放，重新开始
            if (this.backgroundMusicActive) {
                this.startBackgroundMusic();
            }
        }
    }
}

// 导出音频管理器类
window.AudioManager = AudioManager;