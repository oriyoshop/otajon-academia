// ==================== СИСТЕМА ДОСТИЖЕНИЙ ====================
const achievements = {
    'first_blood': { 
        name: 'Первая кровь', 
        desc: 'Решить первый пример', 
        icon: '🩸',
        earned: false 
    },
    'streak_master': { 
        name: 'Серийный игрок', 
        desc: 'Серия из 10 правильных ответов', 
        icon: '🔥',
        earned: false 
    },
    'speed_demon': { 
        name: 'Скорострел', 
        desc: 'Решить 5 примеров за 30 секунд', 
        icon: '⚡',
        earned: false 
    },
    'math_king': { 
        name: 'Король математики', 
        desc: 'Достигнуть 5 уровня', 
        icon: '👑',
        earned: false 
    },
    'friend_master': { 
        name: 'Душа компании', 
        desc: 'Добавить 3 друзей', 
        icon: '🤝',
        earned: false 
    },
    'survivor': { 
        name: 'Выживший', 
        desc: 'Пройти режим выживания', 
        icon: '🛡️',
        earned: false 
    },
    'perfectionist': { 
        name: 'Перфекционист', 
        desc: 'Завершить режим точности', 
        icon: '🎯',
        earned: false 
    },
    'sprinter': { 
        name: 'Спринтер', 
        desc: 'Победить в режиме спринта', 
        icon: '⚡',
        earned: false 
    }
};

// ==================== РЕЙТИНГОВАЯ СИСТЕМА ====================
const LEAGUES = {
    1: { name: '🥉 Бронза', minLevel: 1, maxLevel: 10, class: 'bronze' },
    2: { name: '🥈 Серебро', minLevel: 11, maxLevel: 20, class: 'silver' },
    3: { name: '🥇 Золото', minLevel: 21, maxLevel: 30, class: 'gold' },
    4: { name: '💎 Платина', minLevel: 31, maxLevel: 40, class: 'platinum' },
    5: { name: '🌟 Мастер', minLevel: 41, maxLevel: 100, class: 'master' }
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
    
    // Обновляем активные кнопки
    document.querySelectorAll('.mode-card').forEach(card => card.classList.remove('active'));
    document.querySelectorAll('.mode-card')[getModeIndex(mode)].classList.add('active');
    
    // Показываем/скрываем элементы в зависимости от режима
    const livesDisplay = document.getElementById('livesDisplay');
    if (mode === 'survival') {
        livesDisplay.style.display = 'block';
        lives = 3;
        updateLivesDisplay();
    } else {
        livesDisplay.style.display = 'none';
    }
    
    // Обновляем настройки по умолчанию для режимов
    switch(mode) {
        case 'sprint':
            document.getElementById('duration').value = '30';
            break;
        case 'accuracy':
            document.getElementById('duration').value = '120';
            break;
        case 'survival':
            document.getElementById('duration').value = '999';
            break;
        default:
            document.getElementById('duration').value = '60';
    }
}

function getModeIndex(mode) {
    const modes = ['normal', 'survival', 'accuracy', 'sprint'];
    return modes.indexOf(mode);
}

function updateLivesDisplay() {
    const hearts = document.querySelectorAll('.heart');
    hearts.forEach((heart, index) => {
        heart.style.opacity = index < lives ? '1' : '0.3';
    });
}

// ==================== ИГРОВАЯ ЛОГИКА ====================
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

        currentAnswer = ans;
        break;
    } while (true);

    document.getElementById('equation').textContent = `${a} ${op} ${b} = ?`;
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

function startGame() {
    if (!currentUser) {
        alert('Сначала войдите в аккаунт!');
        return;
    }

    if (!canPlayToday(currentUser)) {
        showTimeLimitModal('Игровое время на сегодня закончилось');
        return;
    }

    // Сброс статистики
    solved = 0; wrong = 0; skipped = 0; streak = 0; attempted = 0;
    totalTime = parseInt(document.getElementById('duration').value) || 60;
    timeLeft = totalTime;
    gameStartTime = Date.now();

    // Активация элементов управления
    document.getElementById('answer').disabled = false;
    document.getElementById('submitBtn').disabled = false;
    document.getElementById('skipBtn').disabled = false;
    document.getElementById('startBtn').disabled = true;
    document.getElementById('stopBtn').disabled = false;

    // Генерация первого уравнения
    genEquation();
    document.getElementById('answer').focus();
    document.getElementById('feedback').textContent = '';
    document.getElementById('feedback').className = 'feedback';

    // Запуск таймера игрового времени
    if (playTimeInterval) {
        clearInterval(playTimeInterval);
    }
    playTimeInterval = setInterval(updatePlayTime, 60000);

    // Запуск игрового таймера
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
    if (playTimeInterval) {
        clearInterval(playTimeInterval);
        playTimeInterval = null;
    }

    // Деактивация элементов управления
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
    document.getElementById('feedback').className = 'feedback';

    // Обработка окончания игры по режимам
    handleGameEnd(timeup);

    // Сохранение статистики
    if (currentUser) {
        saveGameStats();
    }
}

function handleGameEnd(timeup) {
    if (timeup) {
        switch(gameMode) {
            case 'survival':
                alert(`💀 Время вышло! Вы решили ${solved} примеров в режиме выживания!`);
                if (solved >= 10) unlockAchievement('survivor');
                break;
            case 'accuracy':
                alert(`🎯 Режим точности завершен! Ваша точность: ${Math.round((solved/attempted)*100)}%`);
                if (attempted > 0 && solved === attempted) unlockAchievement('perfectionist');
                break;
            case 'sprint':
                alert(`⚡ Спринт завершен! Решено: ${solved} примеров за 30 секунд!`);
                if (solved >= 5) unlockAchievement('sprinter');
                break;
        }
    }
}

function saveGameStats() {
    currentUser.stats.totalSolved += solved;
    currentUser.stats.totalCorrect += solved;
    currentUser.stats.totalTime += totalTime;
    currentUser.stats.bestStreak = Math.max(currentUser.stats.bestStreak, streak);

    // Расчет нового уровня
    const newLevel = Math.floor(currentUser.stats.totalSolved / 10) + 1;
    if (newLevel > currentUser.stats.level) {
        currentUser.stats.level = newLevel;
        alert(`🎉 Поздравляем! Вы достигли ${newLevel} уровня!`);
        if (newLevel >= 5) unlockAchievement('math_king');
    }

    allUsers[currentUser.id] = currentUser;
    localStorage.setItem('mathUsers', JSON.stringify(allUsers));
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
}

function submitAnswer() {
    const val = parseInt(document.getElementById('answer').value);
    if (isNaN(val)) return;

    attempted++;
    
    if (val === currentAnswer) {
        solved++;
        streak++;
        document.getElementById('feedback').textContent = '✅ Верно!';
        document.getElementById('feedback').className = 'feedback ok';
        
        // Бонус за серию в режиме выживания
        if (gameMode === 'survival' && streak % 5 === 0 && lives < 3) {
            lives++;
            updateLivesDisplay();
            document.getElementById('feedback').textContent = `✅ Верно! +1 жизнь! (Серия: ${streak})`;
        }
        
        // Проверка достижения "Первая кровь"
        if (solved === 1) unlockAchievement('first_blood');
        
    } else {
        wrong++;
        
        // Обработка ошибок по режимам
        if (gameMode === 'survival') {
            lives--;
            updateLivesDisplay();
            streak = 0;
            
            if (lives <= 0) {
                document.getElementById('feedback').textContent = '💀 Игра окончена!';
                stopGame();
                return;
            }
        } else if (gameMode === 'accuracy') {
            document.getElementById('feedback').textContent = `❌ Режим точности провален!`;
            stopGame();
            return;
        } else {
            streak = 0;
        }
        
        document.getElementById('feedback').textContent = `❌ Неверно! Правильно: ${currentAnswer}`;
        document.getElementById('feedback').className = 'feedback bad';
    }

    // Проверка достижений
    if (streak >= 10) unlockAchievement('streak_master');
    
    updateStats();
    document.getElementById('answer').value = '';
    genEquation();
    document.getElementById('answer').focus();
}

function skipAnswer() {
    skipped++;
    attempted++;
    streak = 0;
    document.getElementById('feedback').textContent = `⏭️ Пропущено! Правильно: ${currentAnswer}`;
    document.getElementById('feedback').className = 'feedback bad';

    updateStats();
    document.getElementById('answer').value = '';
    genEquation();
    document.getElementById('answer').focus();
}

// ==================== СИСТЕМА ДОСТИЖЕНИЙ ====================
function checkAchievements() {
    if (!currentUser) return;
    
    // Первая кровь
    if (currentUser.stats.totalSolved > 0 && !achievements.first_blood.earned) {
        unlockAchievement('first_blood');
    }
    
    // Серийный игрок
    if (currentUser.stats.bestStreak >= 10 && !achievements.streak_master.earned) {
        unlockAchievement('streak_master');
    }
    
    // Король математики
    if (currentUser.stats.level >= 5 && !achievements.math_king.earned) {
        unlockAchievement('math_king');
    }
    
    // Душа компании
    if (currentUser.stats.friends.length >= 3 && !achievements.friend_master.earned) {
        unlockAchievement('friend_master');
    }
}

function unlockAchievement(achievementId) {
    if (!currentUser.stats.achievements) {
        currentUser.stats.achievements = [];
    }
    
    if (!currentUser.stats.achievements.includes(achievementId)) {
        currentUser.stats.achievements.push(achievementId);
        achievements[achievementId].earned = true;
        
        // Сохраняем в localStorage
        allUsers[currentUser.id] = currentUser;
        localStorage.setItem('mathUsers', JSON.stringify(allUsers));
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        
        // Показываем уведомление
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
    
    // Анимация появления
    setTimeout(() => notification.classList.add('show'), 100);
    
    // Автоудаление через 5 секунд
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
    
    // Загружаем текущее состояние достижений
    loadAchievementsState();
    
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

function loadAchievementsState() {
    if (currentUser && currentUser.stats.achievements) {
        currentUser.stats.achievements.forEach(achievementId => {
            if (achievements[achievementId]) {
                achievements[achievementId].earned = true;
            }
        });
    }
}

function updateAchievementsList() {
    const listDiv = document.getElementById('achievementsList');
    if (!listDiv) return;
    
    let html = '';
    Object.keys(achievements).forEach(achievementId => {
        const achievement = achievements[achievementId];
        const earned = currentUser.stats.achievements && 
                      currentUser.stats.achievements.includes(achievementId);
        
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

// ==================== СИСТЕМА ДРУЗЕЙ ====================
function showFriends() {
    if (!currentUser) {
        alert('Сначала войдите в аккаунт!');
        return;
    }
    
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h2>👥 Система друзей</h2>
            
            <div style="margin: 15px 0;">
                <h3>🔍 Найти друга по ID</h3>
                <input type="text" id="searchFriend" placeholder="Введите ID друга (7 цифр)" style="width: 100%; padding: 10px;">
                <button onclick="searchFriend()" class="btn primary" style="width: 100%; margin: 10px 0;">🔎 Найти друга</button>
                <div id="friendsResults"></div>
            </div>

            <div style="margin: 15px 0;">
                <h3>📞 Мои друзья (${currentUser.stats.friends.length})</h3>
                <div id="myFriendsList"></div>
            </div>

            <button onclick="this.parentElement.parentElement.remove()" class="btn danger">❌ Закрыть</button>
        </div>
    `;
    
    document.body.appendChild(modal);
    updateFriendsList();
}

function searchFriend() {
    const searchId = document.getElementById('searchFriend').value.trim();
    const resultDiv = document.getElementById('friendsResults');
    
    if (!searchId) {
        resultDiv.innerHTML = '<p style="color: #666;">Введите ID друга</p>';
        return;
    }
    
    if (searchId === currentUser.id) {
        resultDiv.innerHTML = '<p style="color: #666;">🤔 Это ваш собственный ID</p>';
        return;
    }

    if (allUsers[searchId]) {
        const user = allUsers[searchId];
        const isFriend = currentUser.stats.friends.includes(user.id);
        
        resultDiv.innerHTML = `
            <div style="padding: 15px; margin: 10px 0; border: 1px solid #ddd; border-radius: 10px;">
                <div>
                    <strong>👤 ${user.username}</strong><br>
                    <small>🆔 ID: ${user.id}</small><br>
                    📊 Уровень: ${user.stats.level}<br>
                    🎯 Решено: ${user.stats.totalSolved} примеров
                </div>
                ${isFriend ? 
                    '<span style="color: green; margin-top: 10px; display: block;">✅ Уже в друзьях</span>' : 
                    '<button onclick="addFriend(\'' + user.id + '\')" class="btn primary" style="margin-top: 10px;">➕ Добавить в друзья</button>'
                }
            </div>
        `;
    } else {
        resultDiv.innerHTML = '<p style="color: #ef4444;">❌ Пользователь с таким ID не найден</p>';
    }
}

function addFriend(userId) {
    if (!currentUser.stats.friends.includes(userId)) {
        currentUser.stats.friends.push(userId);
        allUsers[currentUser.id] = currentUser;
        localStorage.setItem('mathUsers', JSON.stringify(allUsers));
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        alert('✅ Друг добавлен!');
        
        // Проверка достижения
        if (currentUser.stats.friends.length >= 3) {
            unlockAchievement('friend_master');
        }
        
        updateFriendsList();
    } else {
        alert('❌ Этот пользователь уже у вас в друзьях!');
    }
}

function updateFriendsList() {
    const friendsListDiv = document.getElementById('myFriendsList');
    if (!friendsListDiv) return;
    
    if (currentUser.stats.friends.length === 0) {
        friendsListDiv.innerHTML = '<p style="color: #666;">😔 У вас пока нет друзей</p>';
        return;
    }
    
    let html = '';
    currentUser.stats.friends.forEach(friendId => {
        if (allUsers[friendId]) {
            const friend = allUsers[friendId];
            html += `
                <div style="padding: 15px; margin: 10px 0; border: 1px solid #ddd; border-radius: 10px;">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <strong>👤 ${friend.username}</strong><br>
                            <small>🆔 ID: ${friend.id}</small><br>
                            📊 Уровень: ${friend.stats.level} | 🎯 Решено: ${friend.stats.totalSolved}
                        </div>
                        <button onclick="removeFriend('${friend.id}')" class="btn danger">🗑️ Удалить</button>
                    </div>
                </div>
            `;
        }
    });
    friendsListDiv.innerHTML = html;
}

function removeFriend(userId) {
    if (confirm('Удалить этого друга из списка?')) {
        currentUser.stats.friends = currentUser.stats.friends.filter(id => id !== userId);
        allUsers[currentUser.id] = currentUser;
        localStorage.setItem('mathUsers', JSON.stringify(allUsers));
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        alert('✅ Друг удален');
        updateFriendsList();
    }
}

// ==================== ТОП ИГРОКОВ ====================
function showLeaderboard() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h2>🏆 Топ игроков</h2>
            <div id="leaderboardList" style="max-height: 400px; overflow-y: auto;"></div>
            <button onclick="this.parentElement.parentElement.remove()" class="btn danger">❌ Закрыть</button>
        </div>
    `;
    
    document.body.appendChild(modal);
    updateLeaderboard();
}

function updateLeaderboard() {
    const leaderboardDiv = document.getElementById('leaderboardList');
    if (!leaderboardDiv) return;
    
    // Создаем массив пользователей и сортируем по уровню и решенным примерам
    const usersArray = Object.values(allUsers);
    usersArray.sort((a, b) => {
        if (b.stats.level !== a.stats.level) {
            return b.stats.level - a.stats.level;
        }
        return b.stats.totalSolved - a.stats.totalSolved;
    });
    
    let html = '';
    usersArray.slice(0, 10).forEach((user, index) => {
        const league = getLeagueByLevel(user.stats.level);
        html += `
            <div style="padding: 15px; margin: 10px 0; border: 1px solid #ddd; border-radius: 10px;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <span style="font-weight: bold; font-size: 1.2em;">${index + 1}.</span>
                        <div>
                            <strong>👤 ${user.username}</strong>
                            <span class="league-badge ${league.class}">${league.name}</span><br>
                            <small>🆔 ID: ${user.id}</small><br>
                            📊 Уровень: ${user.stats.level} | 🎯 Решено: ${user.stats.totalSolved}
                        </div>
                    </div>
                </div>
            </div>
        `;
    });
    
    if (usersArray.length === 0) {
        html = '<p style="color: #666; text-align: center;">😔 Пока нет игроков в рейтинге</p>';
    }
    
    leaderboardDiv.innerHTML = html;
}

function getLeagueByLevel(level) {
    for (const leagueId in LEAGUES) {
        const league = LEAGUES[leagueId];
        if (level >= league.minLevel && level <= league.maxLevel) {
            return league;
        }
    }
    return LEAGUES[1]; // Бронза по умолчанию
}

// ==================== ТЕМА ====================
function toggleTheme() {
    document.body.classList.toggle('dark');
    document.body.classList.toggle('light');
}

// ==================== ОБРАБОТЧИКИ СОБЫТИЙ ====================
document.getElementById('answer').addEventListener('keyup', function(e) {
    if (e.key === 'Enter' && !e.shiftKey) submitAnswer();
    else if (e.key === 'Enter' && e.shiftKey) skipAnswer();
});

// Инициализация достижений при загрузке
if (currentUser && currentUser.stats.achievements) {
    loadAchievementsState();
}