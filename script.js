let currentUser = null;

function getTodayString() {
    return new Date().toISOString().split('T')[0];
}

function getCurrentWeekDates() {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const monday = new Date(today);
    const diff = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    monday.setDate(today.getDate() - diff);
    
    const weekDays = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
    const dates = [];
    
    for (let i = 0; i < 6; i++) {
        const date = new Date(monday);
        date.setDate(monday.getDate() + i);
        const day = date.getDate().toString().padStart(2, '0');
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        dates.push(`${day}.${month}`);
    }
    
    return dates;
}

function loadUsers() {
    let users = localStorage.getItem('rudbox_users');
    if (!users) {
        const defaultUsers = {
            "тренер": { password: "123456", role: "coach", streak: 0, totalTrainings: 0, lastAttendance: "" }
        };
        localStorage.setItem('rudbox_users', JSON.stringify(defaultUsers));
    } else {
        let usersData = JSON.parse(users);
        const testUsers = ['алексей', 'дмитрий', 'анна', 'alexey', 'dmitry', 'anna', 'Alexey', 'Dmitry', 'Anna'];
        let changed = false;
        testUsers.forEach(name => {
            if (usersData[name]) {
                delete usersData[name];
                changed = true;
            }
        });
        if (changed) {
            localStorage.setItem('rudbox_users', JSON.stringify(usersData));
        }
    }
}

function saveUser(name, userData) {
    const users = JSON.parse(localStorage.getItem('rudbox_users'));
    users[name.toLowerCase()] = userData;
    localStorage.setItem('rudbox_users', JSON.stringify(users));
}

function updateUserRating(name, increment) {
    const users = JSON.parse(localStorage.getItem('rudbox_users'));
    const key = name.toLowerCase();
    if (users[key] && users[key].role === 'user') {
        users[key].totalTrainings = (users[key].totalTrainings || 0) + increment;
        users[key].streak = (users[key].streak || 0) + increment;
        users[key].lastAttendance = getTodayString();
        localStorage.setItem('rudbox_users', JSON.stringify(users));
    }
    renderRating();
    renderStudents();
}

let reports = [];

function loadReports() {
    const saved = localStorage.getItem('rudbox_reports');
    if (saved) {
        reports = JSON.parse(saved);
    } else {
        reports = [];
        saveReports();
    }
    renderCoachReports();
    renderArchive();
}

function saveReports() {
    localStorage.setItem('rudbox_reports', JSON.stringify(reports));
}

let trainings = {
    current: [
        { day: 'Понедельник', time: '19:00-21:00', focus: 'Работа ног, джеб', type: 'ОФП + техника' },
        { day: 'Вторник', time: '20:00-22:00', focus: 'Серии ударов, защита', type: 'Спарринги' },
        { day: 'Среда', time: '19:00-21:00', focus: 'Бой с тенью, кроссфит', type: 'ОФП' },
        { day: 'Четверг', time: '20:00-22:00', focus: 'Работа на мешках', type: 'Техника' },
        { day: 'Пятница', time: '19:00-21:00', focus: 'Спарринги, тактика', type: 'Спарринги' },
        { day: 'Суббота', time: '11:00-13:00', focus: 'Восстановление, растяжка', type: 'Восстановление' }
    ],
    next: []
};

function loadTrainings() {
    const saved = localStorage.getItem('rudbox_trainings');
    if (saved) {
        const data = JSON.parse(saved);
        trainings = data;
    } else {
        trainings.next = JSON.parse(JSON.stringify(trainings.current));
        saveTrainings();
    }
    renderTrainings();
}

function saveTrainings() {
    localStorage.setItem('rudbox_trainings', JSON.stringify(trainings));
}

function renderTrainings() {
    const grid = document.getElementById('trainingsGrid');
    if (!grid) return;
    
    const isLoggedIn = currentUser !== null;
    const week = trainings.current;
    const weekDates = getCurrentWeekDates();
    
    if (!isLoggedIn) {
        grid.innerHTML = `
            <div style="display: flex; justify-content: center; align-items: center; min-height: 300px;">
                <p style="text-align: center; color: #ffffff; margin: 0; padding: 0;">Войдите или зарегистрируйтесь, чтобы увидеть план тренировок</p>
            </div>
        `;
        return;
    }
    
    if (week.length === 0) {
        grid.innerHTML = `
            <div style="display: flex; justify-content: center; align-items: center; min-height: 300px;">
                <p style="text-align: center; color: #ffffff; margin: 0; padding: 0;">План тренировок пока не составлен</p>
            </div>
        `;
        return;
    }
    
    grid.innerHTML = week.map((t, index) => `
        <div class="training-card">
            <h3>${escapeHtml(t.day)} (${weekDates[index]})</h3>
            <p>${escapeHtml(t.time)}</p>
            <p>${escapeHtml(t.focus)}</p>
            <p>${escapeHtml(t.type)}</p>
        </div>
    `).join('');
}

function renderTrainingsEditor() {
    const editor = document.getElementById('trainingsEditor');
    if (!editor) return;
    const weekVal = document.getElementById('weekSelect').value;
    const week = weekVal === '0' ? trainings.current : trainings.next;
    editor.innerHTML = week.map((t, index) => `
        <div class="training-editor">
            <h4>${escapeHtml(t.day)}</h4>
            <input type="text" placeholder="Время" value="${escapeHtml(t.time)}" data-index="${index}" data-field="time" data-week="${weekVal}">
            <input type="text" placeholder="Фокус тренировки" value="${escapeHtml(t.focus)}" data-index="${index}" data-field="focus" data-week="${weekVal}">
            <input type="text" placeholder="Тип тренировки" value="${escapeHtml(t.type)}" data-index="${index}" data-field="type" data-week="${weekVal}">
        </div>
    `).join('');
    
    document.querySelectorAll('#trainingsEditor input').forEach(input => {
        input.addEventListener('change', (e) => {
            const index = parseInt(input.dataset.index);
            const field = input.dataset.field;
            const weekType = input.dataset.week === '0' ? 'current' : 'next';
            trainings[weekType][index][field] = input.value;
            saveTrainings();
            renderTrainings();
        });
    });
}

function renderRating() {
    const container = document.getElementById('ratingTable');
    if (!container) return;
    
    const isLoggedIn = currentUser !== null;
    const users = JSON.parse(localStorage.getItem('rudbox_users'));
    const userList = Object.entries(users)
        .filter(([_, data]) => data.role === 'user')
        .map(([name, data]) => ({ name, streak: data.streak || 0, total: data.totalTrainings || 0 }))
        .sort((a, b) => b.streak - a.streak);
    
    if (!isLoggedIn) {
        container.innerHTML = `
            <div style="display: flex; justify-content: center; align-items: center; min-height: 200px;">
                <p style="text-align: center; color: #ffffff; margin: 0; padding: 0;">Войдите или зарегистрируйтесь, чтобы увидеть рейтинг</p>
            </div>
        `;
        return;
    }
    
    if (userList.length === 0) {
        container.innerHTML = `
            <div style="display: flex; justify-content: center; align-items: center; min-height: 200px;">
                <p style="text-align: center; color: #ffffff; margin: 0; padding: 0;">Пока нет зарегистрированных учеников</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = `
        <div class="rating-header">
            <span>Место</span>
            <span>Ученик</span>
            <span>Серия</span>
        </div>
        ${userList.map((u, idx) => `
            <div class="rating-row ${idx === 0 ? 'highlight' : ''}">
                <span>${idx + 1}</span>
                <span>${escapeHtml(u.name)}</span>
                <span>${u.streak}</span>
            </div>
        `).join('')}
    `;
}

function renderStudents() {
    const container = document.getElementById('studentsList');
    if (!container) return;
    
    const isLoggedIn = currentUser !== null;
    const users = JSON.parse(localStorage.getItem('rudbox_users'));
    const userList = Object.entries(users)
        .filter(([_, data]) => data.role === 'user')
        .map(([name, data]) => ({ name, streak: data.streak || 0, total: data.totalTrainings || 0 }));
    
    if (!isLoggedIn) {
        container.innerHTML = `
            <div style="display: flex; justify-content: center; align-items: center; min-height: 200px;">
                <p style="text-align: center; color: #ffffff; margin: 0; padding: 0;">Войдите или зарегистрируйтесь, чтобы увидеть воспитанников</p>
            </div>
        `;
        return;
    }
    
    if (userList.length === 0) {
        container.innerHTML = `
            <div style="display: flex; justify-content: center; align-items: center; min-height: 200px;">
                <p style="text-align: center; color: #ffffff; margin: 0; padding: 0;">Пока нет воспитанников. Зарегистрируйтесь!</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = userList.map(u => `
        <div class="student-card">
            <div class="student-name">${escapeHtml(u.name)}</div>
            <div class="student-stats">Серия: <span>${u.streak}</span> тренировок</div>
            <div class="student-stats">Всего: <span>${u.total}</span></div>
        </div>
    `).join('');
}

function renderCoachReports() {
    const container = document.getElementById('coachReportsList');
    if (!container) return;
    
    const pendingReports = reports.filter(r => r.status === 'pending').reverse();
    
    if (pendingReports.length === 0) {
        container.innerHTML = `
            <div style="display: flex; justify-content: center; align-items: center; min-height: 200px;">
                <p style="text-align: center; color: #ffffff; margin: 0; padding: 0;">Нет новых отчётов от учеников</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = pendingReports.map(r => `
        <div class="report-card" data-id="${r.id}">
            <div class="report-header">
                <span class="report-user">${escapeHtml(r.userName)}</span>
                <span class="report-date">${r.date}</span>
            </div>
            <div class="report-text">${escapeHtml(r.text)}</div>
            ${r.mediaData ? `
                <div class="report-media">
                    ${r.mediaType === 'photo' ? `<img src="${r.mediaData}" alt="Фото">` : `<video controls src="${r.mediaData}"></video>`}
                </div>
            ` : ''}
            <div class="report-footer">
                <span class="report-status status-pending">Ожидает</span>
                ${currentUser && currentUser.role === 'coach' ? `<button class="approve-btn" data-id="${r.id}">Одобрить</button>` : ''}
            </div>
        </div>
    `).join('');
    
    document.querySelectorAll('.approve-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = parseInt(btn.dataset.id);
            const report = reports.find(r => r.id === id);
            if (report && report.status !== 'approved') {
                report.status = 'approved';
                saveReports();
                updateUserRating(report.userName, 1);
                renderCoachReports();
                renderArchive();
                renderRating();
                alert(`Тренировка ${report.userName} одобрена! +1 к рейтингу.`);
            }
        });
    });
}

function renderArchive() {
    const container = document.getElementById('archiveList');
    if (!container) return;
    
    const isLoggedIn = currentUser !== null;
    let archivedReports = [];
    
    if (isLoggedIn) {
        if (currentUser.role === 'coach') {
            archivedReports = reports.filter(r => r.status === 'approved').reverse();
        } else {
            archivedReports = reports.filter(r => r.userName === currentUser.name && r.status === 'approved').reverse();
        }
    }
    
    if (!isLoggedIn) {
        container.innerHTML = `
            <div style="display: flex; justify-content: center; align-items: center; min-height: 200px;">
                <p style="text-align: center; color: #ffffff; margin: 0; padding: 0;">Войдите или зарегистрируйтесь, чтобы увидеть архив</p>
            </div>
        `;
        return;
    }
    
    if (archivedReports.length === 0) {
        container.innerHTML = `
            <div style="display: flex; justify-content: center; align-items: center; min-height: 200px;">
                <p style="text-align: center; color: #ffffff; margin: 0; padding: 0;">Архив пуст. Одобренные отчёты появятся здесь.</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = archivedReports.map(r => `
        <div class="report-card" data-id="${r.id}">
            <div class="report-header">
                <span class="report-user">${escapeHtml(r.userName)}</span>
                <span class="report-date">${r.date}</span>
            </div>
            <div class="report-text">${escapeHtml(r.text)}</div>
            ${r.mediaData ? `
                <div class="report-media">
                    ${r.mediaType === 'photo' ? `<img src="${r.mediaData}" alt="Фото">` : `<video controls src="${r.mediaData}"></video>`}
                </div>
            ` : ''}
            <div class="report-footer">
                <span class="report-status status-approved">Одобрено</span>
                ${currentUser && currentUser.role === 'coach' ? `<button class="delete-archive-btn" data-id="${r.id}" style="background:#ff4444; color:white; border:none; padding:5px 15px; border-radius:20px; cursor:pointer; margin-left:10px;">Удалить</button>` : ''}
            </div>
        </div>
    `).join('');
    
    document.querySelectorAll('.delete-archive-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = parseInt(btn.dataset.id);
            const reportIndex = reports.findIndex(r => r.id === id);
            if (reportIndex !== -1) {
                if (confirm('Вы уверены, что хотите удалить этот отчёт из архива? Это действие нельзя отменить.')) {
                    reports.splice(reportIndex, 1);
                    saveReports();
                    renderArchive();
                    renderCoachReports();
                    renderUserReports();
                    renderRating();
                    alert('Отчёт удалён из архива');
                }
            }
        });
    });
}

function getUserReports() {
    if (!currentUser || currentUser.role !== 'user') return [];
    return reports.filter(r => r.userName === currentUser.name && r.status === 'pending').reverse();
}

function renderUserReports() {
    const container = document.getElementById('userReportsList');
    if (!container) return;
    
    const userReports = getUserReports();
    
    if (userReports.length === 0) {
        container.innerHTML = `
            <div style="display: flex; justify-content: center; align-items: center; min-height: 200px;">
                <p style="text-align: center; color: #ffffff; margin: 0; padding: 0;">У вас нет отчётов на проверке</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = userReports.map(r => `
        <div class="report-card">
            <div class="report-header">
                <span class="report-user">Ваш отчёт</span>
                <span class="report-date">${r.date}</span>
            </div>
            <div class="report-text">${escapeHtml(r.text)}</div>
            ${r.mediaData ? `
                <div class="report-media">
                    ${r.mediaType === 'photo' ? `<img src="${r.mediaData}" alt="Фото">` : `<video controls src="${r.mediaData}"></video>`}
                </div>
            ` : ''}
            <div class="report-footer">
                <span class="report-status status-pending">Ожидает одобрения</span>
            </div>
        </div>
    `).join('');
}

// ========== ОБРАБОТЧИКИ АВТОРИЗАЦИИ ==========
const menuToggle = document.getElementById('menuToggle');
const nav = document.querySelector('.nav');
if (menuToggle) {
    menuToggle.addEventListener('click', () => nav.classList.toggle('show'));
}

// Функции для модальных окон
function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.style.display = 'block';
}

function hideModals() {
    document.querySelectorAll('.modal').forEach(m => m.style.display = 'none');
}

// Обработчики кнопок
const loginBtn = document.getElementById('loginBtn');
const registerBtn = document.getElementById('registerBtn');

if (loginBtn) {
    loginBtn.addEventListener('click', () => showModal('loginModal'));
} else {
    console.log('Кнопка loginBtn не найдена');
}

if (registerBtn) {
    registerBtn.addEventListener('click', () => showModal('registerModal'));
} else {
    console.log('Кнопка registerBtn не найдена');
}

document.querySelectorAll('.close').forEach(el => {
    el.addEventListener('click', () => hideModals());
});

window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) hideModals();
});

// Регистрация
const doRegister = document.getElementById('doRegister');
if (doRegister) {
    doRegister.addEventListener('click', () => {
        const name = document.getElementById('regName').value.trim();
        const password = document.getElementById('regPassword').value;
        const errorEl = document.getElementById('registerError');
        
        if (!name || !password) {
            errorEl.textContent = 'Заполните все поля';
            return;
        }
        
        if (name.toLowerCase() === 'тренер') {
            errorEl.textContent = 'Это имя зарезервировано для тренера';
            return;
        }
        
        const users = JSON.parse(localStorage.getItem('rudbox_users'));
        if (users[name.toLowerCase()]) {
            errorEl.textContent = 'Пользователь с таким именем уже существует';
            return;
        }
        
        users[name.toLowerCase()] = { 
            password: password, 
            role: 'user', 
            streak: 0, 
            totalTrainings: 0, 
            lastAttendance: '' 
        };
        localStorage.setItem('rudbox_users', JSON.stringify(users));
        
        errorEl.textContent = '';
        alert('Регистрация успешна! Теперь войдите.');
        document.getElementById('registerModal').style.display = 'none';
        document.getElementById('regName').value = '';
        document.getElementById('regPassword').value = '';
    });
}

// Вход
const doLogin = document.getElementById('doLogin');
if (doLogin) {
    doLogin.addEventListener('click', () => {
        const name = document.getElementById('loginName').value.trim();
        const password = document.getElementById('loginPassword').value;
        const errorEl = document.getElementById('loginError');
        
        const users = JSON.parse(localStorage.getItem('rudbox_users'));
        const user = users[name.toLowerCase()];
        
        if (!user || user.password !== password) {
            errorEl.textContent = 'Неверное имя или пароль';
            return;
        }
        
        currentUser = { name: name.toLowerCase(), role: user.role };
        localStorage.setItem('rudbox_current_user', JSON.stringify(currentUser));
        updateUIForUser();
        document.getElementById('loginModal').style.display = 'none';
        document.getElementById('loginName').value = '';
        document.getElementById('loginPassword').value = '';
    });
}

// Выход
const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('rudbox_current_user');
        currentUser = null;
        updateUIForUser();
    });
}

function updateUIForUser() {
    const saved = localStorage.getItem('rudbox_current_user');
    if (saved) {
        currentUser = JSON.parse(saved);
    } else {
        currentUser = null;
    }
    
    const authDiv = document.getElementById('authButtons');
    const userDiv = document.getElementById('userInfo');
    const userNameSpan = document.getElementById('userNameDisplay');
    const reportForm = document.getElementById('reportForm');
    const notLogged = document.getElementById('notLoggedReport');
    const trainerPanel = document.getElementById('trainingsEditorPanel');
    const coachReportsSection = document.getElementById('coachReports');
    const userReportsSection = document.getElementById('userReports');
    const archiveSection = document.getElementById('archive');
    
    if (currentUser) {
        if (authDiv) authDiv.style.display = 'none';
        if (userDiv) userDiv.style.display = 'flex';
        if (userNameSpan) userNameSpan.textContent = currentUser.name;
        
        if (reportForm) reportForm.style.display = 'block';
        if (notLogged) notLogged.style.display = 'none';
        
        if (currentUser.role === 'coach') {
            if (trainerPanel) trainerPanel.style.display = 'block';
            if (coachReportsSection) coachReportsSection.style.display = 'block';
            if (userReportsSection) userReportsSection.style.display = 'none';
            if (archiveSection) archiveSection.style.display = 'block';
            renderTrainingsEditor();
            renderCoachReports();
        } else {
            if (trainerPanel) trainerPanel.style.display = 'none';
            if (coachReportsSection) coachReportsSection.style.display = 'none';
            if (userReportsSection) userReportsSection.style.display = 'block';
            if (archiveSection) archiveSection.style.display = 'block';
            renderUserReports();
        }
    } else {
        if (authDiv) authDiv.style.display = 'flex';
        if (userDiv) userDiv.style.display = 'none';
        if (reportForm) reportForm.style.display = 'none';
        if (notLogged) notLogged.style.display = 'block';
        if (trainerPanel) trainerPanel.style.display = 'none';
        if (coachReportsSection) coachReportsSection.style.display = 'none';
        if (userReportsSection) userReportsSection.style.display = 'none';
        if (archiveSection) archiveSection.style.display = 'block';
    }
    
    renderTrainings();
    renderRating();
    renderStudents();
    renderArchive();
}

function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });
}

document.getElementById('submitReportBtn')?.addEventListener('click', async () => {
    if (!currentUser || currentUser.role !== 'user') {
        alert('Только зарегистрированные ученики могут отправлять отчёты');
        return;
    }
    
    const text = document.getElementById('reportText').value.trim();
    const fileInput = document.getElementById('reportFile');
    
    if (!text) {
        alert('Напишите отчёт о тренировке');
        return;
    }
    
    let mediaData = null;
    let mediaType = 'photo';
    
    if (fileInput && fileInput.files.length > 0) {
        const file = fileInput.files[0];
        const fileType = file.type;
        
        if (fileType.startsWith('image/')) {
            mediaType = 'photo';
        } else if (fileType.startsWith('video/')) {
            mediaType = 'video';
        } else {
            alert('Поддерживаются только изображения (jpg, png) и видео');
            return;
        }
        
        if (file.size > 10 * 1024 * 1024) {
            alert('Файл слишком большой. Максимум 10 МБ');
            return;
        }
        
        mediaData = await fileToBase64(file);
    }
    
    const newReport = {
        id: Date.now(),
        userName: currentUser.name,
        text: text,
        mediaData: mediaData,
        mediaType: mediaType,
        date: getTodayString(),
        status: 'pending'
    };
    
    reports.unshift(newReport);
    saveReports();
    renderCoachReports();
    renderUserReports();
    renderArchive();
    
    document.getElementById('reportText').value = '';
    if (fileInput) fileInput.value = '';
    
    const msgDiv = document.getElementById('reportMessage');
    if (msgDiv) {
        msgDiv.style.display = 'block';
        msgDiv.innerHTML = 'Отчёт отправлен тренеру! Ожидайте подтверждения.';
        setTimeout(() => msgDiv.style.display = 'none', 3000);
    }
});

document.getElementById('saveTrainingsBtn')?.addEventListener('click', () => {
    saveTrainings();
    alert('План тренировок сохранён!');
    renderTrainings();
});

document.getElementById('weekSelect')?.addEventListener('change', () => {
    renderTrainingsEditor();
});

document.getElementById('calcBtn')?.addEventListener('click', () => {
    const gender = document.getElementById('gender').value;
    const age = parseFloat(document.getElementById('age').value);
    const weight = parseFloat(document.getElementById('weight').value);
    const height = parseFloat(document.getElementById('height').value);
    const activity = parseFloat(document.getElementById('activity').value);
    
    if (!age || !weight || !height) {
        alert('Заполните все поля');
        return;
    }
    
    let bmr;
    if (gender === 'male') {
        bmr = 88.36 + (13.4 * weight) + (4.8 * height) - (5.7 * age);
    } else {
        bmr = 447.6 + (9.2 * weight) + (3.1 * height) - (4.3 * age);
    }
    
    const maintenance = Math.round(bmr * activity);
    const cut = Math.round(maintenance - 300);
    const bulk = Math.round(maintenance + 300);
    
    const calcResult = document.getElementById('calcResult');
    if (calcResult) {
        calcResult.innerHTML = `
            Поддержание веса: ${maintenance} ккал/день<br>
            Для похудения: ${cut} ккал/день<br>
            Для набора массы: ${bulk} ккал/день
        `;
    }
    
    const sportInfo = document.getElementById('sportInfo');
    if (sportInfo) {
        sportInfo.innerHTML = `
            Боксёру нужно ${Math.round(weight * 2)} г белка в день (2г/кг веса)<br>
            Углеводы до тренировки: за 1.5 часа до занятий<br>
            Вода: минимум 2 литра в день
        `;
    }
});

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// ========== ИНИЦИАЛИЗАЦИЯ ==========
loadUsers();
loadTrainings();
loadReports();
renderRating();
renderStudents();
updateUIForUser();