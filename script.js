// =============================================
// МУЗЫКАЛЬНЫЙ ПЛЕЕР
// =============================================

let currentAudio = null;
let currentTrackIndex = 0;
let isPlaying = false;
let isShuffled = false;
let isRepeating = false;
let tracks = [];
let isDragging = false;

// Элементы плеера
let player, playBtn, pauseBtn, prevBtn, nextBtn, shuffleBtn, repeatBtn;
let progress, progressBar, progressHandle, currentTimeEl, durationEl, volumeSlider;

// Загрузка списка музыки
async function loadMusic() {
    const tracksList = document.getElementById('tracks-list');
    const trackCount = document.getElementById('track-count');
    
    // Показываем загрузку
    tracksList.innerHTML = '<div class="track">Загрузка треков...</div>';
    trackCount.textContent = 'Загрузка...';
    
    try {
        // =============================================
        // СПИСОК ТРЕКОВ - ДОБАВЛЯЙТЕ СВОИ ФАЙЛЫ ЗДЕСЬ
        // =============================================
        tracks = [
            {
                name: "Пробуждение",
                file: "music/Пробуждение.mp3",
                filename: "Пробуждение.mp3",
                duration: "0:00"
            }
            // Чтобы добавить больше треков, раскомментируйте ниже:
            /*
            ,
            {
                name: "Карнавал Тьмы",
                file: "music/Карнавал_Тьмы.mp3",
                filename: "Карнавал_Тьмы.mp3",
                duration: "0:00"
            },
            {
                name: "Ритм Хаоса", 
                file: "music/Ритм_Хаоса.mp3",
                filename: "Ритм_Хаоса.mp3",
                duration: "0:00"
            }
            */
        ];
        
        // Обновляем счетчик
        trackCount.textContent = `Найдено треков: ${tracks.length}`;
        
        // Очищаем список
        tracksList.innerHTML = '';
        
        if (tracks.length === 0) {
            tracksList.innerHTML = `
                <div class="no-tracks">
                    <p>Треки не найдены</p>
                    <p>Добавьте MP3 файлы в папку music/</p>
                </div>
            `;
            return;
        }
        
        // Создаем элементы для каждого трека
        tracks.forEach((track, index) => {
            const trackElement = document.createElement('div');
            trackElement.className = 'track';
            trackElement.setAttribute('data-index', index);
            trackElement.innerHTML = `
                <div class="track-info">
                    <h3>${track.name}</h3>
                    <div class="file-name">${track.filename}</div>
                    <div class="track-duration">${track.duration}</div>
                </div>
                <div class="track-controls">
                    <button class="track-btn play-track-btn" onclick="playTrack(${index})">▶ Слушать</button>
                    <a href="${track.file}" download="${track.filename}" class="track-btn secondary">⬇ Скачать</a>
                </div>
            `;
            tracksList.appendChild(trackElement);
            
            // Предзагрузка длительности трека
            loadTrackDuration(track, index);
        });
        
        // Инициализируем плеер
        initPlayer();
        
    } catch (error) {
        console.error('Ошибка загрузки музыки:', error);
        tracksList.innerHTML = `
            <div class="no-tracks">
                <p>Ошибка загрузки треков</p>
                <p>Проверьте наличие файла в папке music/</p>
                <button class="track-btn" onclick="loadMusic()">🔄 Обновить</button>
            </div>
        `;
        trackCount.textContent = 'Ошибка';
    }
}

// Загрузка длительности трека
function loadTrackDuration(track, index) {
    const audio = new Audio();
    audio.src = track.file;
    audio.addEventListener('loadedmetadata', function() {
        const duration = formatTime(audio.duration);
        tracks[index].duration = duration;
        tracks[index].audioDuration = audio.duration;
        
        // Обновляем отображение длительности
        const trackElement = document.querySelector(`.track[data-index="${index}"]`);
        if (trackElement) {
            const durationEl = trackElement.querySelector('.track-duration');
            if (durationEl) {
                durationEl.textContent = duration;
            }
        }
    });
}

// Инициализация плеера
function initPlayer() {
    // Создаем элемент аудио
    currentAudio = new Audio();
    
    // Находим элементы управления
    player = document.querySelector('.music-player-container');
    playBtn = document.getElementById('play-btn');
    pauseBtn = document.getElementById('pause-btn');
    prevBtn = document.getElementById('prev-btn');
    nextBtn = document.getElementById('next-btn');
    shuffleBtn = document.getElementById('shuffle-btn');
    repeatBtn = document.getElementById('repeat-btn');
    progress = document.getElementById('progress');
    progressBar = document.getElementById('progress-bar');
    progressHandle = document.getElementById('progress-handle');
    currentTimeEl = document.getElementById('current-time');
    durationEl = document.getElementById('duration');
    volumeSlider = document.getElementById('volume');
    
    // Устанавливаем начальную громкость
    currentAudio.volume = volumeSlider.value / 100;
    
    // Назначаем обработчики событий
    setupPlayerEvents();
    
    // Обновляем информацию о текущем треке
    updatePlayerInfo();
}

// Настройка событий плеера
function setupPlayerEvents() {
    // Кнопки управления
    playBtn.addEventListener('click', playCurrentTrack);
    pauseBtn.addEventListener('click', pauseTrack);
    prevBtn.addEventListener('click', playPrevTrack);
    nextBtn.addEventListener('click', playNextTrack);
    shuffleBtn.addEventListener('click', toggleShuffle);
    repeatBtn.addEventListener('click', toggleRepeat);
    
    // Прогресс бар - исправленная перемотка
    progress.addEventListener('click', handleProgressClick);
    progress.addEventListener('mousedown', startDrag);
    progress.addEventListener('touchstart', startDrag);
    
    // Глобальные события для drag
    document.addEventListener('mousemove', handleDrag);
    document.addEventListener('touchmove', handleDrag);
    document.addEventListener('mouseup', stopDrag);
    document.addEventListener('touchend', stopDrag);
    
    // Громкость
    volumeSlider.addEventListener('input', setVolume);
    
    // События аудио
    currentAudio.addEventListener('timeupdate', updateProgress);
    currentAudio.addEventListener('ended', onTrackEnd);
    currentAudio.addEventListener('loadedmetadata', updateDuration);
}

// Воспроизведение трека по индексу
function playTrack(index) {
    if (index < 0 || index >= tracks.length) return;
    
    currentTrackIndex = index;
    const track = tracks[index];
    
    // Останавливаем текущий трек
    if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
    }
    
    // Устанавливаем новый источник
    currentAudio.src = track.file;
    
    // Воспроизводим
    playCurrentTrack();
    
    // Обновляем информацию
    updatePlayerInfo();
    highlightCurrentTrack();
}

// Воспроизведение текущего трека
function playCurrentTrack() {
    if (!currentAudio.src) return;
    
    currentAudio.play().then(() => {
        isPlaying = true;
        updatePlayPauseButtons();
    }).catch(error => {
        console.error('Ошибка воспроизведения:', error);
        showError('Ошибка воспроизведения аудио');
    });
}

// Пауза
function pauseTrack() {
    currentAudio.pause();
    isPlaying = false;
    updatePlayPauseButtons();
}

// Следующий трек
function playNextTrack() {
    let nextIndex;
    
    if (isShuffled) {
        nextIndex = getRandomTrackIndex();
    } else {
        nextIndex = (currentTrackIndex + 1) % tracks.length;
    }
    
    playTrack(nextIndex);
}

// Предыдущий трек
function playPrevTrack() {
    let prevIndex;
    
    if (isShuffled) {
        prevIndex = getRandomTrackIndex();
    } else {
        prevIndex = (currentTrackIndex - 1 + tracks.length) % tracks.length;
    }
    
    playTrack(prevIndex);
}

// Случайный трек
function getRandomTrackIndex() {
    if (tracks.length <= 1) return 0;
    
    let randomIndex;
    do {
        randomIndex = Math.floor(Math.random() * tracks.length);
    } while (randomIndex === currentTrackIndex);
    return randomIndex;
}

// Переключение перемешивания
function toggleShuffle() {
    isShuffled = !isShuffled;
    shuffleBtn.classList.toggle('active', isShuffled);
}

// Переключение повтора
function toggleRepeat() {
    isRepeating = !isRepeating;
    repeatBtn.classList.toggle('active', isRepeating);
}

// Обработчик клика по прогресс бару
function handleProgressClick(e) {
    if (!currentAudio.duration) return;
    
    const progressRect = progress.getBoundingClientRect();
    const clickX = e.clientX - progressRect.left;
    const progressWidth = progressRect.width;
    const seekTime = (clickX / progressWidth) * currentAudio.duration;
    
    currentAudio.currentTime = seekTime;
    updateProgress();
}

// Начало перетаскивания
function startDrag(e) {
    isDragging = true;
    if (e.type === 'touchstart') {
        e.clientX = e.touches[0].clientX;
    }
    handleDrag(e);
}

// Обработка перетаскивания
function handleDrag(e) {
    if (!isDragging || !currentAudio.duration) return;
    
    e.preventDefault();
    
    const progressRect = progress.getBoundingClientRect();
    let clientX;
    
    if (e.type === 'touchmove') {
        clientX = e.touches[0].clientX;
    } else {
        clientX = e.clientX;
    }
    
    const dragX = Math.max(0, Math.min(clientX - progressRect.left, progressRect.width));
    const seekTime = (dragX / progressRect.width) * currentAudio.duration;
    
    currentAudio.currentTime = seekTime;
    updateProgress();
}

// Окончание перетаскивания
function stopDrag() {
    isDragging = false;
}

// Обновление прогресса
function updateProgress() {
    if (!currentAudio.duration || isDragging) return;
    
    const progressPercent = (currentAudio.currentTime / currentAudio.duration) * 100;
    progressBar.style.width = `${progressPercent}%`;
    
    // Обновляем позицию бегунка
    if (progressHandle) {
        progressHandle.style.left = `calc(${progressPercent}% - 8px)`;
    }
    
    currentTimeEl.textContent = formatTime(currentAudio.currentTime);
}

// Установка громкости
function setVolume() {
    currentAudio.volume = volumeSlider.value / 100;
}

// Обновление длительности
function updateDuration() {
    durationEl.textContent = formatTime(currentAudio.duration);
}

// Обработчик окончания трека
function onTrackEnd() {
    if (isRepeating) {
        // Повтор текущего трека
        currentAudio.currentTime = 0;
        currentAudio.play();
    } else {
        // Следующий трек
        playNextTrack();
    }
}

// Обновление кнопок play/pause
function updatePlayPauseButtons() {
    if (isPlaying) {
        playBtn.style.display = 'none';
        pauseBtn.style.display = 'flex';
    } else {
        playBtn.style.display = 'flex';
        pauseBtn.style.display = 'none';
    }
}

// Обновление информации о треке
function updatePlayerInfo() {
    const track = tracks[currentTrackIndex];
    if (!track) return;
    
    const trackTitle = document.getElementById('current-track-title');
    if (trackTitle) {
        trackTitle.textContent = track.name;
    }
}

// Подсветка текущего трека
function highlightCurrentTrack() {
    // Убираем подсветку со всех треков
    document.querySelectorAll('.track').forEach(track => {
        track.classList.remove('active');
    });
    
    // Подсвечиваем текущий трек
    const currentTrackElement = document.querySelector(`.track[data-index="${currentTrackIndex}"]`);
    if (currentTrackElement) {
        currentTrackElement.classList.add('active');
    }
}

// Форматирование времени
function formatTime(seconds) {
    if (isNaN(seconds)) return "0:00";
    
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

// =============================================
// МОБИЛЬНОЕ МЕНЮ
// =============================================

function initMobileMenu() {
    const menuBtn = document.querySelector('.mobile-menu-btn');
    const navMenu = document.querySelector('nav ul');
    
    if (menuBtn && navMenu) {
        menuBtn.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            menuBtn.textContent = navMenu.classList.contains('active') ? '✕' : '☰';
        });
        
        // Закрытие меню при клике на ссылку
        document.querySelectorAll('nav a').forEach(link => {
            link.addEventListener('click', () => {
                navMenu.classList.remove('active');
                menuBtn.textContent = '☰';
            });
        });
        
        // Закрытие меню при клике вне его
        document.addEventListener('click', (e) => {
            if (!e.target.closest('nav')) {
                navMenu.classList.remove('active');
                menuBtn.textContent = '☰';
            }
        });
    }
}

// =============================================
// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// =============================================

function initSmoothScroll() {
    document.querySelectorAll('nav a').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({ 
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

function initNavScroll() {
    window.addEventListener('scroll', () => {
        const nav = document.querySelector('nav');
        if (window.scrollY > 100) {
            nav.style.background = 'rgba(0, 0, 0, 0.98)';
        } else {
            nav.style.background = 'rgba(0, 0, 0, 0.95)';
        }
    });
}

function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #ff0000;
        color: white;
        padding: 1rem;
        border-radius: 5px;
        z-index: 10000;
        max-width: 300px;
        box-shadow: 0 4px 12px rgba(255,0,0,0.3);
    `;
    errorDiv.textContent = message;
    
    document.body.appendChild(errorDiv);
    
    setTimeout(() => {
        if (errorDiv.parentNode) {
            errorDiv.parentNode.removeChild(errorDiv);
        }
    }, 5000);
}

// =============================================
// ИНИЦИАЛИЗАЦИЯ ПРИЛОЖЕНИЯ
// =============================================

function initApp() {
    initMobileMenu();
    initSmoothScroll();
    initNavScroll();
    loadMusic();
    
    console.log('🎵 Vyrrx Music Player initialized successfully!');
}

// Делаем функции глобальными
window.loadMusic = loadMusic;
window.playTrack = playTrack;
window.playCurrentTrack = playCurrentTrack;
window.pauseTrack = pauseTrack;
window.playNextTrack = playNextTrack;
window.playPrevTrack = playPrevTrack;
window.toggleShuffle = toggleShuffle;
window.toggleRepeat = toggleRepeat;

// Загрузка при старте
document.addEventListener('DOMContentLoaded', initApp);