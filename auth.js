// ==================== ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ ====================
let currentUser = null;
let allUsers = JSON.parse(localStorage.getItem('mathUsers')) || {};
let playTimeInterval = null;

// ==================== ГЕОГРАФИЧЕСКИЕ ДАННЫЕ ====================
const COUNTRIES = {
    'RU': '🇷🇺 Россия',
    'KZ': '🇰🇿 Казахстан', 
    'BY': '🇧🇾 Беларусь',
    'UA': '🇺🇦 Украина',
    'US': '🇺🇸 США',
    'DE': '🇩🇪 Германия',
    'FR': '🇫🇷 Франция',
    'CN': '🇨🇳 Китай',
    'JP': '🇯🇵 Япония',
    'KR': '🇰🇷 Корея',
    'BR': '🇧🇷 Бразилия',
    'IN': '🇮🇳 Индия',
    'TR': '🇹🇷 Турция',
    'GB': '🇬🇧 Великобритания',
    'IT': '🇮🇹 Италия',
    'ES': '🇪🇸 Испания',
    'CA': '🇨🇦 Канада',
    'AU': '🇦🇺 Австралия'
};

const CITIES = {
    'RU': ['Москва', 'Санкт-Петербург', 'Новосибирск', 'Екатеринбург', 'Казань', 'Нижний Новгород', 'Челябинск', 'Самара', 'Омск', 'Ростов-на-Дону', 'Краснодар', 'Воронеж'],
    'KZ': ['Нур-Султан', 'Алматы', 'Шымкент', 'Караганда', 'Актобе', 'Тараз', 'Павлодар', 'Усть-Каменогорск'],
    'BY': ['Минск', 'Гомель', 'Могилёв', 'Витебск', 'Гродно', 'Брест', 'Барановичи'],
    'UA': ['Киев', 'Харьков', 'Одесса', 'Днепр', 'Запорожье', 'Львов', 'Кривой Рог'],
    'US': ['Нью-Йорк', 'Лос-Анджелес', 'Чикаго', 'Хьюстон', 'Финикс', 'Филадельфия'],
    'DE': ['Берлин', 'Гамбург', 'Мюнхен', 'Кёльн', 'Франкфурт', 'Штутгарт'],
    'FR': ['Париж', 'Марсель', 'Лион', 'Тулуза', 'Ницца', 'Нант']
};

// ==================== РОДИТЕЛЬСКИЙ КОНТРОЛЬ ====================
const AGE_LIMITS = {
    '6-12': 60,    // 1 час
    '13-15': 90,   // 1.5 часа  
    '16-17': 120,  // 2 часа
    '18+': 180     // 3 часа
};

function calculateAge(birthDate) {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--;
    }
    return age;
}

function getAgeGroup(age) {
    if (age >= 6 && age <= 12) return '6-12';
    if (age >= 13 && age <= 15) return '13-15';
    if (age >= 16 && age <= 17) return '16-17';
    if (age >= 18) return '18+';
    return 'under6';
}

function getTimeLimit(age) {
    const ageGroup = getAgeGroup(age);
    return AGE_LIMITS[ageGroup] || 0;
}

function canPlayToday(user) {
    if (!user || !user.birthDate) return false;
    
    const today = new Date().toDateString();
    const lastPlayDate = user.lastPlayDate ? new Date(user.lastPlayDate).toDateString() : null;
    
    if (lastPlayDate === today) {
        const timePlayedToday = user.dailyPlayTime || 0;
        const age = calculateAge(user.birthDate);
        const timeLimit = getTimeLimit(age);
        return timePlayedToday < timeLimit;
    }
    
    return true;
}

function getRemainingTime(user) {
    if (!user || !user.birthDate) return 0;
    
    const today = new Date().toDateString();
    const lastPlayDate = user.lastPlayDate ? new Date(user.lastPlayDate).toDateString() : null;
    const age = calculateAge(user.birthDate);
    const timeLimit = getTimeLimit(age);
    
    if (lastPlayDate === today) {
        const timePlayedToday = user.dailyPlayTime || 0;
        return Math.max(0, timeLimit - timePlayedToday);
    }
    
    return timeLimit;
}

function showRemainingTime(minutes) {
    const timeDisplay = document.getElementById('timeLimitDisplay');
    if (!timeDisplay) return;
    
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    timeDisplay.textContent = `⏰ ${hours}ч ${mins}м осталось`;
    timeDisplay.style.background = minutes < 30 ? '#ff6b6b' : '#51cf66';
    timeDisplay.style.display = 'block';
}

// ==================== СИСТЕМА ПОЛЬЗОВАТЕЛЕЙ ====================
function generateShortUserId() {
    return Math.floor(1000000 + Math.random() * 9000000).toString();
}

function showRegister() {
    document.getElementById('authForm').style.display = 'none';
    document.getElementById('registerForm').style.display = 'block';
    fillCountries();
}

function showLogin() {
    document.getElementById('registerForm').style.display = 'none';
    document.getElementById('authForm').style.display = 'block';
}

function fillCountries() {
    const countrySelect = document.getElementById('regCountry');
    if (!countrySelect) return;
    
    countrySelect.innerHTML = '<option value="">Выберите страну</option>';
    for (const [code, name] of Object.entries(COUNTRIES)) {
        countrySelect.innerHTML += `<option value="${code}">${name}</option>`;
    }
}

function onCountryChange() {
    const countrySelect = document.getElementById('regCountry');
    const citySelect = document.getElementById('regCity');
    
    if (!countrySelect || !citySelect) return;
    
    citySelect.innerHTML = '<option value="">Выберите город</option>';
    const cities = CITIES[countrySelect.value] || [];
    
    cities.forEach(city => {
        citySelect.innerHTML += `<option value="${city}">${city}</option>`;
    });
}

function register() {
    const username = document.getElementById('regUsername').value.trim();
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirmPassword').value;
    const birthDate = document.getElementById('birthDate').value;
    const country = document.getElementById('regCountry').value;
    const city = document.getElementById('regCity').value;

    // Валидация
    if (!birthDate) {
        alert('Пожалуйста, укажите дату рождения');
        return;
    }
    
    if (!country || !city) {
        alert('Пожалуйста, выберите страну и город');
        return;
    }
    
    const age = calculateAge(birthDate);
    if (age < 6) {
        alert('Извините, игра доступна для детей от 6 лет');
        return;
    }
    
    if (username.length < 3) {
        alert('Логин должен быть не менее 3 символов');
        return;
    }
    
    if (password.length < 4) {
        alert('Пароль должен быть не менее 4 символов');
        return;
    }
    
    if (password !== confirmPassword) {
        alert('Пароли не совпадают');
        return;
    }

    // Проверка уникальности логина
    for (const userId in allUsers) {
        if (allUsers[userId].username.toLowerCase() === username.toLowerCase()) {
            alert('Этот логин уже занят!');
            return;
        }
    }

    // Создание пользователя
    const userId = generateShortUserId();
    const userData = {
        id: userId,
        username: username,
        password: password,
        birthDate: birthDate,
        age: age,
        country: country,
        city: city,
        location: `${city}, ${COUNTRIES[country]}`,
        createdAt: new Date().toISOString(),
        lastPlayDate: null,
        dailyPlayTime: 0,
        stats: {
            totalSolved: 0,
            totalCorrect: 0,
            totalTime: 0,
            bestStreak: 0,
            level: 1,
            friends: [],
            achievements: [],
            multiplayer: {
                wins: 0,
                losses: 0,
                draws: 0,
                rating: 1000
            }
        },
        rewardStreak: 0,
        lastRewardDate: null,
        isOnline: true,
        lastSeen: new Date().toISOString()
    };

    allUsers[userId] = userData;
    localStorage.setItem('mathUsers', JSON.stringify(allUsers));
    
    currentUser = userData;
    localStorage.setItem('currentUser', JSON.stringify(userData));
    
    document.getElementById('authModal').style.display = 'none';
    updateUserInterface();
    
    const timeLimit = getTimeLimit(age);
    alert(`🎉 Добро пожаловать, ${username}!\n\n📍 ${userData.location}\n⏰ Лимит: ${timeLimit} мин/день\n🎮 Уровень: 1\n🆔 ID: ${userId}`);
}

function login() {
    const username = document.getElementById('authUsername').value.trim();
    const password = document.getElementById('authPassword').value;

    let foundUser = null;
    for (const userId in allUsers) {
        const user = allUsers[userId];
        if (user.username.toLowerCase() === username.toLowerCase() && user.password === password) {
            foundUser = user;
            break;
        }
    }

    if (foundUser) {
        currentUser = foundUser;
        currentUser.isOnline = true;
        currentUser.lastSeen = new Date().toISOString();
        
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        document.getElementById('authModal').style.display = 'none';
        updateUserInterface();
        
        if (!canPlayToday(currentUser)) {
            showTimeLimitModal('Игровое время на сегодня закончилось');
        } else {
            const remainingTime = getRemainingTime(currentUser);
            showRemainingTime(remainingTime);
        }
    } else {
        alert('❌ Неверный логин или пароль');
    }
}

function logout() {
    if (confirm('Вы уверены, что хотите выйти?')) {
        if (playTimeInterval) {
            clearInterval(playTimeInterval);
            playTimeInterval = null;
        }
        
        if (currentUser) {
            currentUser.isOnline = false;
            currentUser.lastSeen = new Date().toISOString();
            allUsers[currentUser.id] = currentUser;
            localStorage.setItem('mathUsers', JSON.stringify(allUsers));
        }
        
        currentUser = null;
        localStorage.removeItem('currentUser');
        document.getElementById('authModal').style.display = 'flex';
        
        const timeDisplay = document.getElementById('timeLimitDisplay');
        if (timeDisplay) timeDisplay.style.display = 'none';
        
        updateUserInterface();
    }
}

function loadUser() {
    allUsers = JSON.parse(localStorage.getItem('mathUsers')) || {};
    const savedUser = localStorage.getItem('currentUser');
    
    if (savedUser) {
        try {
            currentUser = JSON.parse(savedUser);
            currentUser.isOnline = true;
            document.getElementById('authModal').style.display = 'none';
            updateUserInterface();
            
            if (canPlayToday(currentUser)) {
                const remainingTime = getRemainingTime(currentUser);
                showRemainingTime(remainingTime);
            }
        } catch (error) {
            console.error('Ошибка загрузки пользователя:', error);
            localStorage.removeItem('currentUser');
        }
    }
}

function updateUserInterface() {
    const greeting = document.getElementById('userGreeting');
    if (currentUser) {
        const league = getLeagueByLevel(currentUser.stats.level);
        greeting.innerHTML = `👋 ${currentUser.username} <span class="league-badge ${league.class}">${league.name}</span>`;
    } else {
        greeting.textContent = 'Гость';
    }
}

// ==================== ПРОФИЛЬ ====================
function showProfile() {
    if (!currentUser) {
        alert('Сначала войдите в аккаунт!');
        return;
    }

    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h2>👤 Мой профиль</h2>
            <div style="background: #f0f0f0; padding: 15px; border-radius: 10px; margin: 10px 0;">
                <strong>🆔 ID:</strong> ${currentUser.id}<br>
                <strong>📍 Местоположение:</strong> ${currentUser.location}<br>
                <strong>🎮 Уровень:</strong> ${currentUser.stats.level}
            </div>
            
            <div style="margin: 20px 0;">
                <h3>📊 Статистика</h3>
                <p>✅ Решено примеров: ${currentUser.stats.totalSolved}</p>
                <p>🔥 Лучшая серия: ${currentUser.stats.bestStreak}</p>
                <p>👥 Друзей: ${currentUser.stats.friends.length}</p>
                <p>🏆 Рейтинг мультиплеера: ${currentUser.stats.multiplayer.rating}</p>
                <p>⏰ Лимит времени: ${getTimeLimit(currentUser.age)} мин/день</p>
            </div>

            <button onclick="this.parentElement.parentElement.remove()" class="btn danger">❌ Закрыть</button>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// ==================== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ====================
function getLeagueByLevel(level) {
    if (level >= 41) return { name: '🌟 Мастер', class: 'master' };
    if (level >= 31) return { name: '💎 Платина', class: 'platinum' };
    if (level >= 21) return { name: '🥇 Золото', class: 'gold' };
    if (level >= 11) return { name: '🥈 Серебро', class: 'silver' };
    return { name: '🥉 Бронза', class: 'bronze' };
}

function showTimeLimitModal(message) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h2>⏰ Время игры</h2>
            <div style="text-align: center; padding: 20px;">
                <div style="font-size: 3em;">🕒</div>
                <h3>${message}</h3>
                <p>Игра будет доступна завтра!</p>
            </div>
            <button onclick="closeModalAndLogout()" class="btn danger">🚪 Выйти</button>
        </div>
    `;
    document.body.appendChild(modal);
}

function closeModalAndLogout() {
    document.querySelector('.modal')?.remove();
    logout();
}

function toggleTheme() {
    document.body.classList.toggle('dark');
    document.body.classList.toggle('light');
}

// Загружаем пользователя при старте
loadUser();