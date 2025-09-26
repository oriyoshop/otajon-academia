// ==================== СИСТЕМА ДОСТИЖЕНИЙ ====================
const achievements = {
    'first_blood': { name: 'Первая кровь', desc: 'Решить первый пример', icon: '🩸' },
    'streak_master': { name: 'Серийный игрок', desc: 'Серия из 10 правильных ответов', icon: '🔥' },
    'speed_demon': { name: 'Скорострел', desc: 'Решить 5 примеров за 30 секунд', icon: '⚡' },
    'math_king': { name: 'Король математики', desc: 'Достигнуть 5 уровня', icon: '👑' },
    'friend_master': { name: 'Душа компании', desc: 'Добавить 3 друзей', icon: '🤝' },
    'survivor': { name: 'Выживший', desc: 'Пройти режим выживания', icon: '🛡️' },
    'perfectionist': { name: 'Перфекционист', desc: 'Завершить режим точности', icon: '🎯' },
    'sprinter': { name: 'Спринтер', desc: 'Победить в режиме спринта', icon: '⚡' },
    'multiplayer_king': { name: 'Король мультиплеера', desc: 'Выиграть 10 мультиплеерных игр', icon: '👑' },
    'world_traveler': { name: 'Путешественник', desc: 'Играть с игроками из 5 разных стран', icon: '🌎' }
};

// ==================== ПЕРЕМЕННЫЕ ИГРЫ ====================
let gameMode = 'normal';
let lives = 3;
let timer = null;
let totalTime = 60;
let timeLeft = 60;
let currentAnswer = 0;
let attempted = 0, solved = 0, wrong = 0, skipped = 0, streak = 0;
let gameStartTime = 0;

// ==================== РЕЖИМЫ ИГРЫ ====================
function setGameMode(mode) {
    gameMode = mode;
    
    // Обновляем активные карточки
    document.querySelectorAll('.mode-card').forEach(card => card.classList.remove('active'));
    event.currentTarget.classList.add('active');
    
    // Настройки для режимов
    const livesDisplay = document.getElementById('livesDisplay');
    const durationInput = document.getElementById('duration');
    
    switch(mode) {
        case 'survival':
            livesDisplay.style.display = 'block';
            lives = 3;
            updateLivesDisplay();
            durationInput.value = '999';
            break;
        case 'accuracy':
            livesDisplay.style.display = 'none';
            durationInput.value = '120';
            break;
        case 'sprint':
            livesDisplay.style.display = 'none';
            durationInput.value = '30';
            break;
        default:
            livesDisplay.style.display = 'none';
            durationInput.value = '60';
    }
}

function updateLivesDisplay() {
    const hearts = document.querySelectorAll('.heart');
    hearts.forEach((heart, index) => {
        heart.style.opacity = index < lives ? '1' : '0.3';
    });
}

// ==================== ОСНОВНАЯ ИГРОВАЯ ЛОГИКА ====================
function genEquation() {
    const diff = document.getElementById('difficulty').value;
    const ops = [];
    document.querySelectorAll('.operations input:checked').forEach(cb => ops.push(cb.value));
    if (ops.length === 0) ops.push('+');

    let a, b, op, ans;

    do {
        if (diff === 'easy') { 
            a = Math.floor(Math.random() * 12) + 1; 
            b = Math.floor(Math.random() * 12) + 1; 
        } else if (diff === 'medium') { 
            a = Math.floor(Math.random() * 40) + 10; 
            b = Math.floor(Math.random() * 40) + 10; 
        } else { 
            a = Math.floor(Math.random() * 150) + 50; 
            b = Math.floor(Math.random() * 100) + 50; 
        }

        op = ops[Math.floor(Math.random() * ops.length)];

        if (op === '+') ans = a + b;
        else if (op === '-') ans = a - b;
        else if (op === '*') ans = a * b;
        else if (op === '/') {
            b = Math.floor(Math.random() * 12) + 1;
            a = b * (Math.floor(Math.random() * 12) + 1);
            ans = a / b;
        }

        if (document.getElementById('negatives').value === 'no' && ans < 0) continue;

        currentAnswer = Math.round(ans * 100) / 100; // Округляем до 2 знаков
        break;
    } while (true);

    document.getElementById('equation').textContent = `${a} ${op} ${b} = ?`;
}

function startGame() {
    if (!currentUser) {
        alert('Сначала войдите в аккаунт!');
        return;
    }

    // Сброс статистики
    solved = 0; wrong = 0; skipped = 0; streak = 0; attempted = 0;
    totalTime = parseInt(document.getElementById('duration').value) || 60;
    timeLeft = totalTime;
    gameStartTime = Date.now();

    // Активация элементов
    document.getElementById('answer').disabled = false;
    document.getElementById('submitBtn').disabled = false;
    document.getElementById('skipBtn').disabled = false;
    document.getElementById('startBtn').disabled = true;
    document.getElementById('stopBtn').disabled = false;

    genEquation();
    document.getElementById('answer').focus();
    document.getElementById('feedback').textContent = '';
    
    // Запуск таймеров
    timer = setInterval(updateGameTimer, 100);
}

function updateGameTimer() {
    timeLeft -= 0.1;
    if (timeLeft <= 0) {
        stopGame(true);
        return;
    }

    const percent = timeLeft / totalTime;
    document.getElementById('bar').style.transform = `scaleX(${percent})`;

    const minutes = Math.floor(timeLeft / 60);
    const seconds = Math.floor(timeLeft % 60);
    document.getElementById('timeText').textContent = 
        `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

function stopGame(timeup = false) {
    clearInterval(timer);
    
    // Деактивация элементов
    document.getElementById('answer').disabled = true;
    document.getElementById('submitBtn').disabled = true;
    document.getElementById('skipBtn').disabled = true;
    document.getElementById('startBtn').disabled = false;
    document.getElementById('stopBtn').disabled = true;

    const acc = attempted ? Math.round((solved / attempted) * 100) : 0;
    const message = timeup ? 
        `⏰ Время вышло! Решено: ${solved}/${attempted} (${acc}%)` : 
        `⏹️ Остановлено. Решено: ${solved}/${attempted} (${acc}%)`;

    document.getElementById('feedback').textContent = message;

    // Сохранение статистики
    if (currentUser) {
        saveGameStats();
        handleGameEnd(timeup);
    }
}

function submitAnswer() {
    const val = parseFloat(document.getElementById('answer').value);
    if (isNaN(val)) return;

    attempted++;
    
    if (Math.abs(val - currentAnswer) < 0.01) { // Учитываем погрешность
        solved++;
        streak++;
        showFeedback('✅ Верно!', 'ok');
        
        // Бонус за серию в режиме выживания
        if (gameMode === 'survival' && streak % 5 === 0 && lives < 3) {
            lives++;
            updateLivesDisplay();
            showFeedback(`✅ Верно! +1 жизнь! (Серия: ${streak})`, 'ok');
        }
        
        // Достижения
        if (solved === 1) unlockAchievement('first_blood');
        if (streak >= 10) unlockAchievement('streak_master');
        
    } else {
        wrong++;
        handleWrongAnswer();
    }

    updateStats();
    nextEquation();
}

function skipAnswer() {
    attempted++;
    streak = 0;
    showFeedback(`⏭️ Пропущено! Правильно: ${currentAnswer}`, 'bad');
    updateStats();
    nextEquation();
}

function handleWrongAnswer() {
    streak = 0;
    
    if (gameMode === 'survival') {
        lives--;
        updateLivesDisplay();
        
        if (lives <= 0) {
            showFeedback('💀 Игра окончена!', 'bad');
            stopGame();
            return;
        }
        showFeedback(`❌ Неверно! Осталось жизней: ${lives}`, 'bad');
    } else if (gameMode === 'accuracy') {
        showFeedback('❌ Режим точности провален!', 'bad');
        stopGame();
        return;
    } else {
        showFeedback(`❌ Неверно! Правильно: ${currentAnswer}`, 'bad');
    }
}

function nextEquation() {
    document.getElementById('answer').value = '';
    genEquation();
    document.getElementById('answer').focus();
}

function showFeedback(message, type) {
    const feedback = document.getElementById('feedback');
    feedback.textContent = message;
    feedback.className = `feedback ${type}`;
}

function updateStats() {
    document.getElementById('score').textContent = solved;
    document.getElementById('streak').textContent = streak;
    
    const acc = attempted ? Math.round((solved / attempted) * 100) : 0;
    document.getElementById('accuracy').textContent = acc + '%';
    
    const timePassed = (Date.now() - gameStartTime) / 1000;
    const speedVal = timePassed > 0 ? ((solved / timePassed) * 60).toFixed(1) : '0.0';
    document.getElementById('speed').textContent = speedVal;
}

function saveGameStats() {
    currentUser.stats.totalSolved += solved;
    currentUser.stats.totalCorrect += solved;
    currentUser.stats.totalTime += totalTime - timeLeft;
    currentUser.stats.bestStreak = Math.max(currentUser.stats.bestStreak, streak);

    // Расчет уровня
    const newLevel = Math.floor(currentUser.stats.totalSolved / 10) + 1;
    if (newLevel > currentUser.stats.level) {
        currentUser.stats.level = newLevel;
        showLevelUpNotification(newLevel);
        if (newLevel >= 5) unlockAchievement('math_king');
    }

    allUsers[currentUser.id] = currentUser;
    localStorage.setItem('mathUsers', JSON.stringify(allUsers));
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    
    updateUserInterface();
}

function handleGameEnd(timeup) {
    if (timeup) {
        switch(gameMode) {
            case 'survival':
                if (solved >= 10) unlockAchievement('survivor');
                break;
            case 'accuracy':
                if (attempted > 0 && solved === attempted) unlockAchievement('perfectionist');
                break;
            case 'sprint':
                if (solved >= 5) unlockAchievement('sprinter');
                break;
        }
    }
}

// ==================== СИСТЕМА ДОСТИЖЕНИЙ ====================
function unlockAchievement(achievementId) {
    if (!currentUser.stats.achievements.includes(achievementId)) {
        currentUser.stats.achievements.push(achievementId);
        allUsers[currentUser.id] = currentUser;
        localStorage.setItem('mathUsers', JSON.stringify(allUsers));
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        
        showAchievementNotification(achievementId);
    }
}

function showAchievementNotification(achievementId) {
    const achievement = achievements[achievementId];
    const notification = document.createElement('div');
    notification.className = 'achievement-notification';
    notification.innerHTML = `
        <div class="achievement-icon">${achievement.icon}</div>
        <div class="achievement-content">
            <div class="achievement-title">Достижение разблокировано!</div>
            <div class="achievement-name">${achievement.name}</div>
            <div class="achievement-desc">${achievement.desc}</div>
        </div>
    `;
    
    document.body.appendChild(notification);
    setTimeout(() => notification.classList.add('show'), 100);
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 5000);
}

function showAchievements() {
    if (!currentUser) {
        alert('Сначала войдите в аккаунт!');
        return;
    }
    
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h2>🏆 Мои достижения</h2>
            <div id="achievementsList" style="max-height: 400px; overflow-y: auto;"></div>
            <button onclick="this.parentElement.parentElement.remove()" class="btn danger">❌ Закрыть</button>
        </div>
    `;
    
    document.body.appendChild(modal);
    updateAchievementsList();
}

function updateAchievementsList() {
    const listDiv = document.getElementById('achievementsList');
    if (!listDiv) return;
    
    let html = '';
    Object.keys(achievements).forEach(achievementId => {
        const achievement = achievements[achievementId];
        const earned = currentUser.stats.achievements.includes(achievementId);
        
        html += `
            <div class="achievement-item ${earned ? 'earned' : 'locked'}">
                <div class="achievement-icon">${achievement.icon}</div>
                <div class="achievement-info">
                    <div class="achievement-name">${achievement.name}</div>
                    <div class="achievement-desc">${achievement.desc}</div>
                </div>
                <div class="achievement-status">${earned ? '✅' : '🔒'}</div>
            </div>
        `;
    });
    
    listDiv.innerHTML = html;
}

function showLevelUpNotification(level) {
    const notification = document.createElement('div');
    notification.className = 'achievement-notification';
    notification.innerHTML = `
        <div class="achievement-icon">🎉</div>
        <div class="achievement-content">
            <div class="achievement-title">Новый уровень!</div>
            <div class="achievement-name">Уровень ${level}</div>
            <div class="achievement-desc">Поздравляем с достижением!</div>
        </div>
    `;
    
    document.body.appendChild(notification);
    setTimeout(() => notification.classList.add('show'), 100);
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 4000);
}

// ==================== ОБРАБОТЧИКИ ====================
document.getElementById('answer').addEventListener('keyup', function(e) {
    if (e.key === 'Enter') submitAnswer();
});

document.getElementById('regCountry').addEventListener('change', onCountryChange);