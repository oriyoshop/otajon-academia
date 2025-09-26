// ==================== МУЛЬТИПЛЕЕРНАЯ СИСТЕМА ====================
class MultiplayerGame {
    constructor() {
        this.roomId = null;
        this.isHost = false;
        this.players = {};
        this.gameState = 'waiting'; // waiting, playing, finished
        this.roomData = null;
        this.gameTimer = null;
        this.roundTime = 30;
    }
    
    // Создание комнаты
    createRoom(settings) {
        this.roomId = this.generateRoomId();
        this.isHost = true;
        this.roundTime = settings.roundTime || 30;
        
        const roomData = {
            id: this.roomId,
            host: currentUser.id,
            settings: settings,
            players: {
                [currentUser.id]: {
                    username: currentUser.username,
                    score: 0,
                    streak: 0,
                    isReady: true,
                    country: currentUser.country,
                    city: currentUser.city,
                    avatar: this.generateAvatar(currentUser.username),
                    isOnline: true,
                    lastAction: new Date().toISOString()
                }
            },
            currentProblem: null,
            gameStarted: false,
            roundStarted: false,
            roundEndTime: null,
            createdAt: new Date().toISOString(),
            maxPlayers: settings.maxPlayers || 4
        };
        
        this.saveRoom(roomData);
        this.roomData = roomData;
        
        // Запускаем синхронизацию комнаты
        this.startRoomSync();
        
        return roomData;
    }
    
    // Присоединение к комнате
    joinRoom(roomId) {
        const room = this.getRoom(roomId);
        if (!room) {
            alert('❌ Комната не найдена!');
            return null;
        }
        
        if (room.gameStarted) {
            alert('❌ Игра уже началась!');
            return null;
        }
        
        if (Object.keys(room.players).length >= room.maxPlayers) {
            alert('❌ Комната заполнена!');
            return null;
        }
        
        this.roomId = roomId;
        this.isHost = false;
        this.roundTime = room.settings.roundTime;
        
        // Добавляем игрока в комнату
        room.players[currentUser.id] = {
            username: currentUser.username,
            score: 0,
            streak: 0,
            isReady: false,
            country: currentUser.country,
            city: currentUser.city,
            avatar: this.generateAvatar(currentUser.username),
            isOnline: true,
            lastAction: new Date().toISOString()
        };
        
        this.saveRoom(room);
        this.roomData = room;
        this.startRoomSync();
        
        return room;
    }
    
    // Синхронизация комнаты
    startRoomSync() {
        // Эмуляция реального времени - обновляем каждые 2 секунды
        setInterval(() => {
            if (this.roomId) {
                const updatedRoom = this.getRoom(this.roomId);
                if (updatedRoom) {
                    this.roomData = updatedRoom;
                    this.updateLobbyDisplay();
                    
                    // Автоматически начинаем игру, если все готовы и хост начал
                    if (this.isHost === false && updatedRoom.gameStarted && !updatedRoom.roundStarted) {
                        this.startMultiplayerGame();
                    }
                }
            }
        }, 2000);
    }
    
    // Генерация ID комнаты
    generateRoomId() {
        return Math.random().toString(36).substring(2, 8).toUpperCase();
    }
    
    // Генерация аватара
    generateAvatar(username) {
        const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57', '#ff9ff3'];
        const color = colors[username.length % colors.length];
        const emojis = ['👤', '🎮', '🧮', '🌟', '⚡', '🔥', '🎯', '💎'];
        
        return { 
            bgColor: color, 
            text: username.charAt(0).toUpperCase(),
            emoji: emojis[Math.floor(Math.random() * emojis.length)]
        };
    }
    
    // Сохранение комнаты
    saveRoom(roomData) {
        const rooms = JSON.parse(localStorage.getItem('multiplayerRooms')) || {};
        rooms[roomData.id] = roomData;
        localStorage.setItem('multiplayerRooms', JSON.stringify(rooms));
    }
    
    // Получение комнаты
    getRoom(roomId) {
        const rooms = JSON.parse(localStorage.getItem('multiplayerRooms')) || {};
        return rooms[roomId];
    }
    
    // Удаление комнаты
    deleteRoom(roomId) {
        const rooms = JSON.parse(localStorage.getItem('multiplayerRooms')) || {};
        delete rooms[roomId];
        localStorage.setItem('multiplayerRooms', JSON.stringify(rooms));
    }
    
    // Обновление счета игрока
    updatePlayerScore(score, streak) {
        if (!this.roomData) return;
        
        this.roomData.players[currentUser.id].score = score;
        this.roomData.players[currentUser.id].streak = streak;
        this.roomData.players[currentUser.id].lastAction = new Date().toISOString();
        this.saveRoom(this.roomData);
    }
    
    // Генерация проблемы для раунда
    generateProblem() {
        const ops = ['+', '-', '*'];
        const op = ops[Math.floor(Math.random() * ops.length)];
        const a = Math.floor(Math.random() * 50) + 10;
        const b = Math.floor(Math.random() * 50) + 10;
        
        let answer;
        if (op === '+') answer = a + b;
        else if (op === '-') answer = a - b;
        else answer = a * b;
        
        const problem = {
            id: Date.now(),
            equation: `${a} ${op} ${b} = ?`,
            answer: answer,
            timestamp: new Date().toISOString()
        };
        
        if (this.roomData) {
            this.roomData.currentProblem = problem;
            this.roomData.roundStarted = true;
            this.roomData.roundEndTime = new Date(Date.now() + this.roundTime * 1000).toISOString();
            this.saveRoom(this.roomData);
        }
        
        return problem;
    }
    
    // Обновление отображения лобби
    updateLobbyDisplay() {
        const playersDiv = document.getElementById('lobbyPlayers');
        if (!playersDiv || !this.roomData) return;
        
        let html = '';
        Object.values(this.roomData.players).forEach(player => {
            const isCurrentUser = player.username === currentUser.username;
            const status = player.isOnline ? '🟢' : '🔴';
            
            html += `
                <div class="player-card" style="border-left: 4px solid ${player.avatar.bgColor};">
                    <div class="player-avatar" style="background: ${player.avatar.bgColor};">
                        ${player.avatar.text}
                    </div>
                    <div style="flex: 1;">
                        <strong>${player.username} ${isCurrentUser ? '(Вы)' : ''}</strong>
                        <div style="font-size: 0.9em; color: #666;">
                            ${player.city}, ${COUNTRIES[player.country]} ${status}
                        </div>
                        <div style="font-size: 0.8em;">
                            🏆 Очки: ${player.score} | 🔥 Серия: ${player.streak}
                        </div>
                    </div>
                    ${player.isReady ? '✅' : '⏳'}
                </div>
            `;
        });
        
        playersDiv.innerHTML = html;
        
        // Обновляем информацию о комнате
        const infoDiv = document.getElementById('lobbyInfo');
        if (infoDiv) {
            infoDiv.innerHTML = `
                <strong>Код комнаты:</strong> ${this.roomData.id}<br>
                <strong>Игроков:</strong> ${Object.keys(this.roomData.players).length}/${this.roomData.maxPlayers}<br>
                <strong>Время на раунд:</strong> ${this.roundTime} сек
            `;
        }
    }
}

// Глобальный экземпляр мультиплеера
const multiplayer = new MultiplayerGame();

// ==================== ИНТЕРФЕЙС МУЛЬТИПЛЕЕРА ====================
function showMultiplayerMenu() {
    if (!currentUser) {
        alert('Сначала войдите в аккаунт!');
        return;
    }

    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h2>🎮 Мультиплеер</h2>
            <p style="color: #666; margin-bottom: 20px;">Играйте с игроками со всего мира в реальном времени!</p>
            
            <div class="multiplayer-tabs">
                <button class="tab-btn active" onclick="switchMultiplayerTab('create')">🏠 Создать комнату</button>
                <button class="tab-btn" onclick="switchMultiplayerTab('join')">🔗 Присоединиться</button>
                <button class="tab-btn" onclick="switchMultiplayerTab('browse')">🌐 Обзор комнат</button>
            </div>
            
            <div id="multiplayerCreate" class="tab-content active">
                <div style="margin: 20px 0;">
                    <h3>⚙️ Настройки комнаты</h3>
                    <div class="setting-group">
                        <label>👥 Максимум игроков:</label>
                        <select id="maxPlayers">
                            <option value="2">2 игрока</option>
                            <option value="4" selected>4 игрока</option>
                            <option value="6">6 игроков</option>
                        </select>
                    </div>
                    <div class="setting-group">
                        <label>⏱️ Время на раунд (сек):</label>
                        <input type="number" id="roundTime" value="30" min="15" max="120">
                    </div>
                    <button onclick="createMultiplayerRoom()" class="btn primary" style="width: 100%;">
                        🏠 Создать комнату
                    </button>
                </div>
            </div>
            
            <div id="multiplayerJoin" class="tab-content">
                <div style="margin: 20px 0;">
                    <h3>🔗 Присоединение</h3>
                    <div style="display: flex; gap: 10px; margin: 10px 0;">
                        <input type="text" id="roomCode" placeholder="Введите код комнаты" style="flex: 1; padding: 10px;">
                        <button onclick="joinMultiplayerRoom()" class="btn primary">Присоединиться</button>
                    </div>
                    <p style="color: #666; font-size: 0.9em;">Код комнаты - 6 символов (например: A1B2C3)</p>
                </div>
            </div>
            
            <div id="multiplayerBrowse" class="tab-content">
                <div style="margin: 20px 0;">
                    <h3>🌐 Активные комнаты</h3>
                    <div id="activeRoomsList" style="max-height: 200px; overflow-y: auto; margin: 10px 0;">
                        <p style="color: #666; text-align: center;">Загрузка комнат...</p>
                    </div>
                    <button onclick="refreshRoomsList()" class="btn ghost">🔄 Обновить список</button>
                </div>
            </div>

            <button onclick="this.parentElement.parentElement.remove()" class="btn danger">❌ Закрыть</button>
        </div>
    `;
    
    document.body.appendChild(modal);
    refreshRoomsList();
}

function switchMultiplayerTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    
    document.getElementById(`multiplayer${tabName.charAt(0).toUpperCase() + tabName.slice(1)}`).classList.add('active');
    event.target.classList.add('active');
}

function refreshRoomsList() {
    const roomsList = document.getElementById('activeRoomsList');
    if (!roomsList) return;
    
    const rooms = JSON.parse(localStorage.getItem('multiplayerRooms')) || {};
    const roomsArray = Object.values(rooms).filter(room => 
        !room.gameStarted && Object.keys(room.players).length < room.maxPlayers
    );
    
    if (roomsArray.length === 0) {
        roomsList.innerHTML = '<p style="color: #666; text-align: center;">😔 Нет активных комнат</p>';
        return;
    }
    
    let html = '';
    roomsArray.forEach(room => {
        const playerCount = Object.keys(room.players).length;
        html += `
            <div class="room-item" onclick="joinRoomById('${room.id}')">
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px;">
                    <div>
                        <strong>${room.id}</strong><br>
                        <small>👤 ${playerCount}/${room.maxPlayers} игроков | ⏱️ ${room.settings.roundTime}сек</small>
                    </div>
                    <button class="btn primary">Присоединиться</button>
                </div>
            </div>
        `;
    });
    
    roomsList.innerHTML = html;
}

function joinRoomById(roomId) {
    document.getElementById('roomCode').value = roomId;
    switchMultiplayerTab('join');
}

function createMultiplayerRoom() {
    const maxPlayers = parseInt(document.getElementById('maxPlayers').value);
    const roundTime = parseInt(document.getElementById('roundTime').value);
    
    const settings = {
        maxPlayers: maxPlayers,
        roundTime: roundTime,
        difficulty: document.getElementById('difficulty').value,
        operations: Array.from(document.querySelectorAll('.operations input:checked')).map(cb => cb.value)
    };
    
    const room = multiplayer.createRoom(settings);
    showMultiplayerLobby(room);
}

function joinMultiplayerRoom() {
    const roomCode = document.getElementById('roomCode').value.trim().toUpperCase();
    
    if (!roomCode) {
        alert('Введите код комнаты');
        return;
    }
    
    if (roomCode.length !== 6) {
        alert('Код комнаты должен содержать 6 символов');
        return;
    }
    
    const room = multiplayer.joinRoom(roomCode);
    if (room) {
        showMultiplayerLobby(room);
    }
}

function showMultiplayerLobby(room) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h2>🎮 Лобби комнаты ${room.id}</h2>
            <div id="lobbyInfo" style="background: #f0f0f0; padding: 15px; border-radius: 10px; margin: 10px 0;">
                <!-- Информация о комнате -->
            </div>
            
            <h3>👥 Игроки в комнате</h3>
            <div id="lobbyPlayers" style="margin: 15px 0; max-height: 300px; overflow-y: auto;">
                <!-- Список игроков -->
            </div>
            
            <div id="lobbyControls" style="margin: 20px 0;">
                ${multiplayer.isHost ? 
                    `<button onclick="startMultiplayerGame()" class="btn primary" style="width: 100%;">
                        🚀 Начать игру (${Object.keys(room.players).length}/${room.maxPlayers})
                    </button>` :
                    `<p style="color: #666; text-align: center;">⏳ Ожидаем начала игры от создателя комнаты...</p>`
                }
            </div>
            
            <button onclick="leaveMultiplayerRoom()" class="btn danger">🚪 Покинуть комнату</button>
        </div>
    `;
    
    document.querySelector('.modal')?.remove();
    document.body.appendChild(modal);
    multiplayer.updateLobbyDisplay();
}

function startMultiplayerGame() {
    if (!multiplayer.isHost) return;
    
    multiplayer.roomData.gameStarted = true;
    multiplayer.saveRoom(multiplayer.roomData);
    
    // Показываем игровой интерфейс
    showMultiplayerGameInterface();
}

function showMultiplayerGameInterface() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h2>🎮 Мультиплеер - Раунд 1</h2>
            <div style="background: #f0f0f0; padding: 15px; border-radius: 10px; margin: 10px 0;">
                <div style="display: flex; justify-content: space-between;">
                    <span>⏱️ Осталось: <strong id="roundTimer">30</strong>сек</span>
                    <span>🎯 Раунд: <strong>1/5</strong></span>
                </div>
            </div>
            
            <div id="multiplayerEquation" class="equation" style="font-size: 2.5em;">
                Загрузка...
            </div>
            
            <div class="answer-section">
                <input type="number" id="multiplayerAnswer" placeholder="Введите ответ" style="width: 100%;">
                <button onclick="submitMultiplayerAnswer()" class="btn primary">✅ Ответить</button>
            </div>
            
            <div id="multiplayerScores" style="margin: 20px 0;">
                <h3>🏆 Текущие результаты</h3>
                <div id="scoresList"></div>
            </div>
        </div>
    `;
    
    document.querySelector('.modal')?.remove();
    document.body.appendChild(modal);
    
    // Генерируем первую задачу
    multiplayer.generateProblem();
    document.getElementById('multiplayerEquation').textContent = multiplayer.roomData.currentProblem.equation;
    document.getElementById('multiplayerAnswer').focus();
    
    // Запускаем таймер раунда
    startRoundTimer();
}

function startRoundTimer() {
    let timeLeft = multiplayer.roundTime;
    const timerElement = document.getElementById('roundTimer');
    
    const timer = setInterval(() => {
        timeLeft--;
        timerElement.textContent = timeLeft;
        
        if (timeLeft <= 0) {
            clearInterval(timer);
            endMultiplayerRound();
        }
    }, 1000);
}

function submitMultiplayerAnswer() {
    const answer = parseInt(document.getElementById('multiplayerAnswer').value);
    if (isNaN(answer)) return;
    
    const correctAnswer = multiplayer.roomData.currentProblem.answer;
    if (answer === correctAnswer) {
        // Начисляем очки
        multiplayer.updatePlayerScore(
            multiplayer.roomData.players[currentUser.id].score + 10,
            multiplayer.roomData.players[currentUser.id].streak + 1
        );
        showFeedback('✅ Верно! +10 очков', 'ok');
    } else {
        multiplayer.updatePlayerScore(
            multiplayer.roomData.players[currentUser.id].score,
            0
        );
        showFeedback(`❌ Неверно! Правильно: ${correctAnswer}`, 'bad');
    }
    
    document.getElementById('multiplayerAnswer').value = '';
}

function endMultiplayerRound() {
    alert('Раунд завершен!');
    // Здесь будет логика завершения раунда и перехода к следующему
}

function leaveMultiplayerRoom() {
    if (confirm('Покинуть комнату?')) {
        if (multiplayer.roomId) {
            multiplayer.deleteRoom(multiplayer.roomId);
        }
        multiplayer.roomId = null;
        multiplayer.roomData = null;
        document.querySelector('.modal')?.remove();
    }
}