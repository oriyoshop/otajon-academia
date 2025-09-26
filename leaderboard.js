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
            
            <div style="margin: 20px 0;">
                <h3>🔍 Найти игроков</h3>
                <div style="display: flex; gap: 10px;">
                    <input type="text" id="searchPlayer" placeholder="Поиск по имени или ID" style="flex: 1; padding: 10px;">
                    <button onclick="searchPlayers()" class="btn primary">Поиск</button>
                </div>
                <div id="searchResults" style="margin-top: 10px;"></div>
            </div>

            <div style="margin: 20px 0;">
                <h3>📞 Мои друзья <span style="color: #666;">(${currentUser.stats.friends.length})</span></h3>
                <div id="friendsList" style="max-height: 300px; overflow-y: auto;"></div>
            </div>

            <button onclick="this.parentElement.parentElement.remove()" class="btn danger">❌ Закрыть</button>
        </div>
    `;
    
    document.body.appendChild(modal);
    updateFriendsList();
}

function searchPlayers() {
    const query = document.getElementById('searchPlayer').value.trim().toLowerCase();
    const resultsDiv = document.getElementById('searchResults');
    
    if (!query) {
        resultsDiv.innerHTML = '<p style="color: #666;">Введите имя или ID для поиска</p>';
        return;
    }
    
    const results = [];
    for (const userId in allUsers) {
        const user = allUsers[userId];
        if (user.id === currentUser.id) continue;
        
        if (user.username.toLowerCase().includes(query) || user.id.includes(query)) {
            results.push(user);
        }
    }
    
    if (results.length === 0) {
        resultsDiv.innerHTML = '<p style="color: #666;">😔 Игроки не найдены</p>';
        return;
    }
    
    let html = '';
    results.slice(0, 5).forEach(user => {
        const isFriend = currentUser.stats.friends.includes(user.id);
        const league = getLeagueByLevel(user.stats.level);
        
        html += `
            <div class="player-card" style="margin: 10px 0; padding: 15px; border: 1px solid #ddd; border-radius: 10px;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <strong>👤 ${user.username}</strong>
                        <span class="league-badge ${league.class}">${league.name}</span><br>
                        <small>🆔 ${user.id} | 📍 ${user.location}</small><br>
                        <small>🎮 Уровень ${user.stats.level} | ✅ ${user.stats.totalSolved} примеров</small>
                    </div>
                    <div>
                        ${isFriend ? 
                            '<span style="color: green;">✅ В друзьях</span>' :
                            `<button onclick="addFriend('${user.id}')" class="btn primary">➕ Добавить</button>`
                        }
                    </div>
                </div>
            </div>
        `;
    });
    
    resultsDiv.innerHTML = html;
}

function addFriend(userId) {
    if (!currentUser.stats.friends.includes(userId)) {
        currentUser.stats.friends.push(userId);
        allUsers[currentUser.id] = currentUser;
        localStorage.setItem('mathUsers', JSON.stringify(allUsers));
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        
        // Проверяем достижение
        if (currentUser.stats.friends.length >= 3) {
            unlockAchievement('friend_master');
        }
        
        // Проверяем достижение "Путешественник"
        checkWorldTravelerAchievement();
        
        updateFriendsList();
        alert('✅ Игрок добавлен в друзья!');
    }
}

function removeFriend(userId) {
    if (confirm('Удалить из друзей?')) {
        currentUser.stats.friends = currentUser.stats.friends.filter(id => id !== userId);
        allUsers[currentUser.id] = currentUser;
        localStorage.setItem('mathUsers', JSON.stringify(allUsers));
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        updateFriendsList();
        alert('✅ Игрок удален из друзей');
    }
}

function updateFriendsList() {
    const friendsList = document.getElementById('friendsList');
    if (!friendsList) return;
    
    if (currentUser.stats.friends.length === 0) {
        friendsList.innerHTML = '<p style="color: #666; text-align: center;">😔 У вас пока нет друзей</p>';
        return;
    }
    
    let html = '';
    currentUser.stats.friends.forEach(friendId => {
        const friend = allUsers[friendId];
        if (!friend) return;
        
        const league = getLeagueByLevel(friend.stats.level);
        const status = friend.isOnline ? '🟢 Онлайн' : '🔴 Оффлайн';
        
        html += `
            <div class="player-card" style="margin: 10px 0; padding: 15px; border: 1px solid #ddd; border-radius: 10px;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div style="flex: 1;">
                        <strong>👤 ${friend.username}</strong>
                        <span class="league-badge ${league.class}">${league.name}</span><br>
                        <small>📍 ${friend.location} | ${status}</small><br>
                        <small>🎮 Уровень ${friend.stats.level} | ✅ ${friend.stats.totalSolved} примеров</small>
                    </div>
                    <div>
                        <button onclick="removeFriend('${friend.id}')" class="btn danger">🗑️ Удалить</button>
                    </div>
                </div>
            </div>
        `;
    });
    
    friendsList.innerHTML = html;
}

function checkWorldTravelerAchievement() {
    const friendCountries = new Set();
    currentUser.stats.friends.forEach(friendId => {
        const friend = allUsers[friendId];
        if (friend) {
            friendCountries.add(friend.country);
        }
    });
    
    if (friendCountries.size >= 5) {
        unlockAchievement('world_traveler');
    }
}

// ==================== ТОП ИГРОКОВ ====================
function showLeaderboard() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h2>🏆 Топ игроков</h2>
            
            <div style="margin: 15px 0;">
                <div style="display: flex; gap: 10px; margin-bottom: 15px;">
                    <button class="tab-btn active" onclick="switchLeaderboardTab('global')">🌍 Глобальный рейтинг</button>
                    <button class="tab-btn" onclick="switchLeaderboardTab('country')">🇷🇺 По странам</button>
                    <button class="tab-btn" onclick="switchLeaderboardTab('city')">🏙️ По городам</button>
                </div>
                
                <div id="leaderboardGlobal" class="tab-content active">
                    <div id="globalLeaderboard" style="max-height: 400px; overflow-y: auto;"></div>
                </div>
                
                <div id="leaderboardCountry" class="tab-content">
                    <div id="countryLeaderboard" style="max-height: 400px; overflow-y: auto;"></div>
                </div>
                
                <div id="leaderboardCity" class="tab-content">
                    <div id="cityLeaderboard" style="max-height: 400px; overflow-y: auto;"></div>
                </div>
            </div>

            <button onclick="this.parentElement.parentElement.remove()" class="btn danger">❌ Закрыть</button>
        </div>
    `;
    
    document.body.appendChild(modal);
    updateGlobalLeaderboard();
}

function switchLeaderboardTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    
    document.getElementById(`leaderboard${tabName.charAt(0).toUpperCase() + tabName.slice(1)}`).classList.add('active');
    event.target.classList.add('active');
    
    switch(tabName) {
        case 'global':
            updateGlobalLeaderboard();
            break;
        case 'country':
            updateCountryLeaderboard();
            break;
        case 'city':
            updateCityLeaderboard();
            break;
    }
}

function updateGlobalLeaderboard() {
    const leaderboardDiv = document.getElementById('globalLeaderboard');
    if (!leaderboardDiv) return;
    
    const usersArray = Object.values(allUsers);
    usersArray.sort((a, b) => {
        if (b.stats.level !== a.stats.level) {
            return b.stats.level - a.stats.level;
        }
        return b.stats.totalSolved - a.stats.totalSolved;
    });
    
    let html = '';
    usersArray.slice(0, 20).forEach((user, index) => {
        const league = getLeagueByLevel(user.stats.level);
        const isCurrentUser = currentUser && user.id === currentUser.id;
        
        html += `
            <div class="player-card" style="margin: 10px 0; padding: 15px; border-left: 4px solid ${isCurrentUser ? '#4facfe' : '#ddd'};">
                <div style="display: flex; align-items: center; gap: 15px;">
                    <div style="font-weight: bold; font-size: 1.2em; width: 30px;">${index + 1}.</div>
                    <div style="flex: 1;">
                        <strong>${user.username} ${isCurrentUser ? '(Вы)' : ''}</strong>
                        <span class="league-badge ${league.class}">${league.name}</span><br>
                        <small>📍 ${user.location} | 🎮 Уровень ${user.stats.level}</small><br>
                        <small>✅ ${user.stats.totalSolved} примеров | 🔥 ${user.stats.bestStreak} серия</small>
                    </div>
                    <div style="text-align: right;">
                        <div class="location-card">${user.city}</div><br>
                        <small>${COUNTRIES[user.country]}</small>
                    </div>
                </div>
            </div>
        `;
    });
    
    leaderboardDiv.innerHTML = html || '<p style="color: #666; text-align: center;">😔 Нет данных для отображения</p>';
}

function updateCountryLeaderboard() {
    const leaderboardDiv = document.getElementById('countryLeaderboard');
    if (!leaderboardDiv) return;
    
    // Группируем по странам
    const countryStats = {};
    Object.values(allUsers).forEach(user => {
        if (!countryStats[user.country]) {
            countryStats[user.country] = {
                country: user.country,
                totalPlayers: 0,
                totalSolved: 0,
                averageLevel: 0
            };
        }
        countryStats[user.country].totalPlayers++;
        countryStats[user.country].totalSolved += user.stats.totalSolved;
    });
    
    // Сортируем по количеству игроков
    const countriesArray = Object.values(countryStats).sort((a, b) => b.totalPlayers - a.totalPlayers);
    
    let html = '';
    countriesArray.forEach((country, index) => {
        html += `
            <div class="player-card" style="margin: 10px 0; padding: 15px;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <strong>${index + 1}. ${COUNTRIES[country.country]}</strong><br>
                        <small>👥 Игроков: ${country.totalPlayers} | ✅ Примеров: ${country.totalSolved}</small>
                    </div>
                    <div class="location-card">${country.totalPlayers} игроков</div>
                </div>
            </div>
        `;
    });
    
    leaderboardDiv.innerHTML = html || '<p style="color: #666; text-align: center;">😔 Нет данных для отображения</p>';
}

function updateCityLeaderboard() {
    const leaderboardDiv = document.getElementById('cityLeaderboard');
    if (!leaderboardDiv) return;
    
    // Группируем по городам
    const cityStats = {};
    Object.values(allUsers).forEach(user => {
        const key = `${user.city}-${user.country}`;
        if (!cityStats[key]) {
            cityStats[key] = {
                city: user.city,
                country: user.country,
                totalPlayers: 0,
                totalSolved: 0
            };
        }
        cityStats[key].totalPlayers++;
        cityStats[key].totalSolved += user.stats.totalSolved;
    });
    
    // Сортируем по количеству игроков
    const citiesArray = Object.values(cityStats).sort((a, b) => b.totalPlayers - a.totalPlayers);
    
    let html = '';
    citiesArray.slice(0, 15).forEach((city, index) => {
        html += `
            <div class="player-card" style="margin: 10px 0; padding: 15px;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <strong>${index + 1}. 🏙️ ${city.city}</strong><br>
                        <small>${COUNTRIES[city.country]} | 👥 ${city.totalPlayers} игроков</small>
                    </div>
                    <div class="location-card">${city.totalPlayers}</div>
                </div>
            </div>
        `;
    });
    
    leaderboardDiv.innerHTML = html || '<p style="color: #666; text-align: center;">😔 Нет данных для отображения</p>';
}

// ==================== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ====================
function getLeagueByLevel(level) {
    if (level >= 41) return { name: '🌟 Мастер', class: 'master' };
    if (level >= 31) return { name: '💎 Платина', class: 'platinum' };
    if (level >= 21) return { name: '🥇 Золото', class: 'gold' };
    if (level >= 11) return { name: '🥈 Серебро', class: 'silver' };
    return { name: '🥉 Бронза', class: 'bronze' };
}