class ErrorNoteApp {
    constructor() {
        this.notes = this.loadNotes();
        this.currentReviewIndex = 0;
        this.reviewQueue = [];
        this.reviewedCount = 0;
        this.correctCount = 0;
        this.reviewHistory = this.loadReviewHistory();
        this.isDarkMode = this.loadTheme();
        this.audioContext = null;
        this.dailyGoal = this.loadDailyGoal();
        this.spacedRepetitionData = this.loadSpacedRepetitionData();
        this.formAutoSave = this.loadFormAutoSave();
        this.collections = this.loadCollections();
        this.learningPaths = this.loadLearningPaths();
        this.questionRelations = this.loadQuestionRelations();
        this.tags = this.loadTags();
        this.achievements = this.loadAchievements();
        this.streak = this.loadStreak();
        this.pomodoro = this.loadPomodoro();
        this.selectedNotes = [];
        this.init();
    }

    init() {
        this.applyTheme();
        this.bindEvents();
        this.updateStats();
        this.renderManageList();
        this.renderReviewHistory();
        this.bindKeyboardShortcuts();
        this.updateDailyGoalUI();
        this.renderStatistics();
        this.restoreFormAutoSave();
        this.renderCollections();
        this.renderLearningPaths();
        this.renderTags();
        this.checkAchievements();
        this.updateStreakUI();
        this.renderPomodoro();
        this.renderStudyCalendar();
        this.renderStudyPlan();
    }

    loadPomodoro() {
        const saved = localStorage.getItem('errorNotesPomodoro');
        if (saved) {
            return JSON.parse(saved);
        }
        return {
            workDuration: 25,
            breakDuration: 5,
            isRunning: false,
            isBreak: false,
            timeLeft: 25 * 60,
            sessionsCompleted: 0,
            totalSessionsToday: 0,
            lastDate: null
        };
    }

    savePomodoro() {
        localStorage.setItem('errorNotesPomodoro', JSON.stringify(this.pomodoro));
    }

    startPomodoro() {
        const today = new Date().toDateString();
        if (this.pomodoro.lastDate !== today) {
            this.pomodoro.totalSessionsToday = 0;
            this.pomodoro.lastDate = today;
        }

        this.pomodoro.isRunning = true;
        this.pomodoro.interval = setInterval(() => {
            this.pomodoro.timeLeft--;
            this.updatePomodoroDisplay();
            if (this.pomodoro.timeLeft <= 0) {
                this.pomodoroCompleted();
            }
        }, 1000);
        this.savePomodoro();
        this.renderPomodoro();
    }

    pausePomodoro() {
        this.pomodoro.isRunning = false;
        if (this.pomodoro.interval) {
            clearInterval(this.pomodoro.interval);
        }
        this.savePomodoro();
        this.renderPomodoro();
    }

    resetPomodoro() {
        this.pausePomodoro();
        this.pomodoro.timeLeft = this.pomodoro.isBreak ?
            this.pomodoro.breakDuration * 60 :
            this.pomodoro.workDuration * 60;
        this.savePomodoro();
        this.renderPomodoro();
    }

    pomodoroCompleted() {
        this.pausePomodoro();
        if (!this.pomodoro.isBreak) {
            this.pomodoro.sessionsCompleted++;
            this.pomodoro.totalSessionsToday++;
            this.playSound('correct');
            this.showToast('🍅 番茄钟完成！休息一下吧~', 'success');
            this.pomodoro.isBreak = true;
            this.pomodoro.timeLeft = this.pomodoro.breakDuration * 60;
        } else {
            this.playSound('correct');
            this.showToast('☕ 休息结束！继续学习~', 'success');
            this.pomodoro.isBreak = false;
            this.pomodoro.timeLeft = this.pomodoro.workDuration * 60;
        }
        this.savePomodoro();
        this.renderPomodoro();
        this.checkAchievements();
    }

    updatePomodoroDisplay() {
        const display = document.getElementById('pomodoroDisplay');
        if (!display) return;
        const minutes = Math.floor(this.pomodoro.timeLeft / 60);
        const seconds = this.pomodoro.timeLeft % 60;
        const timeStr = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        const status = this.pomodoro.isBreak ? '☕ 休息中' : '🍅 学习中';
        display.innerHTML = `
            <div class="pomodoro-timer">
                <div class="pomodoro-time">${timeStr}</div>
                <div class="pomodoro-status">${status}</div>
                <div class="pomodoro-sessions">今日完成 ${this.pomodoro.totalSessionsToday} 个番茄</div>
            </div>
        `;
    }

    renderPomodoro() {
        const container = document.getElementById('pomodoroContainer');
        if (!container) return;

        const minutes = Math.floor(this.pomodoro.timeLeft / 60);
        const seconds = this.pomodoro.timeLeft % 60;
        const timeStr = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        const status = this.pomodoro.isBreak ? '☕ 休息中' : '🍅 学习中';
        const progress = this.pomodoro.isBreak ?
            ((this.pomodoro.breakDuration * 60 - this.pomodoro.timeLeft) / (this.pomodoro.breakDuration * 60)) * 100 :
            ((this.pomodoro.workDuration * 60 - this.pomodoro.timeLeft) / (this.pomodoro.workDuration * 60)) * 100;

        container.innerHTML = `
            <div class="pomodoro-card">
                <div class="pomodoro-progress-ring">
                    <svg viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r="45" fill="none" stroke="#e0e0e0" stroke-width="8"/>
                        <circle cx="50" cy="50" r="45" fill="none" stroke="${this.pomodoro.isBreak ? '#52c41a' : '#667eea'}" stroke-width="8"
                            stroke-dasharray="${2 * Math.PI * 45}"
                            stroke-dashoffset="${2 * Math.PI * 45 * (1 - progress / 100)}"
                            transform="rotate(-90 50 50)"/>
                    </svg>
                    <div class="pomodoro-time-overlay">${timeStr}</div>
                </div>
                <div class="pomodoro-info">
                    <div class="pomodoro-status">${status}</div>
                    <div class="pomodoro-sessions">今日完成 ${this.pomodoro.totalSessionsToday} 个番茄</div>
                </div>
                <div class="pomodoro-controls">
                    ${this.pomodoro.isRunning ?
                        '<button class="btn btn-secondary" onclick="app.pausePomodoro()">暂停</button>' :
                        '<button class="btn btn-primary" onclick="app.startPomodoro()">开始</button>'
                    }
                    <button class="btn btn-secondary" onclick="app.resetPomodoro()">重置</button>
                </div>
                <div class="pomodoro-settings">
                    <label>学习时长: <input type="number" id="pomodoroWork" value="${this.pomodoro.workDuration}" min="1" max="60" onchange="app.updatePomodoroSettings()"> 分钟</label>
                    <label>休息时长: <input type="number" id="pomodoroBreak" value="${this.pomodoro.breakDuration}" min="1" max="30" onchange="app.updatePomodoroSettings()"> 分钟</label>
                </div>
            </div>
        `;
    }

    updatePomodoroSettings() {
        const work = parseInt(document.getElementById('pomodoroWork').value);
        const breakTime = parseInt(document.getElementById('pomodoroBreak').value);
        if (work >= 1 && work <= 60) this.pomodoro.workDuration = work;
        if (breakTime >= 1 && breakTime <= 30) this.pomodoro.breakDuration = breakTime;
        if (!this.pomodoro.isRunning) {
            this.pomodoro.timeLeft = this.pomodoro.isBreak ?
                this.pomodoro.breakDuration * 60 :
                this.pomodoro.workDuration * 60;
        }
        this.savePomodoro();
        this.renderPomodoro();
    }

    renderStudyCalendar() {
        const container = document.getElementById('studyCalendar');
        if (!container) return;

        const today = new Date();
        const year = today.getFullYear();
        const month = today.getMonth();

        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const daysInMonth = lastDay.getDate();
        const startDay = firstDay.getDay();

        const studyData = this.getStudyDataForMonth(year, month);

        let html = `
            <div class="calendar-header">
                <button class="btn btn-secondary btn-sm" onclick="app.changeCalendarMonth(-1)">◀</button>
                <span class="calendar-title">${year}年${month + 1}月</span>
                <button class="btn btn-secondary btn-sm" onclick="app.changeCalendarMonth(1)">▶</button>
            </div>
            <div class="calendar-weekdays">
                <span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span>
            </div>
            <div class="calendar-grid">
        `;

        for (let i = 0; i < startDay; i++) {
            html += '<div class="calendar-day empty"></div>';
        }

        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const data = studyData[dateStr] || { reviewed: 0, added: 0, correct: 0 };
            const intensity = Math.min(data.reviewed + data.added, 5);
            const isToday = day === today.getDate() && month === today.getMonth();
            const isFuture = new Date(year, month, day) > today;

            html += `
                <div class="calendar-day ${isToday ? 'today' : ''} ${isFuture ? 'future' : ''}"
                    data-date="${dateStr}"
                    style="background-color: ${this.getCalendarColor(intensity)};">
                    <span class="day-number">${day}</span>
                    ${data.reviewed > 0 || data.added > 0 ? `
                        <div class="day-info">
                            <span class="review-count">📖${data.reviewed}</span>
                            <span class="add-count">➕${data.added}</span>
                        </div>
                    ` : ''}
                </div>
            `;
        }

        html += '</div>';

        const totalReviewed = Object.values(studyData).reduce((sum, d) => sum + d.reviewed, 0);
        const totalAdded = Object.values(studyData).reduce((sum, d) => sum + d.added, 0);
        const activeDays = Object.keys(studyData).length;

        html += `
            <div class="calendar-summary">
                <div class="summary-item">
                    <span class="summary-value">${activeDays}</span>
                    <span class="summary-label">学习天数</span>
                </div>
                <div class="summary-item">
                    <span class="summary-value">${totalReviewed}</span>
                    <span class="summary-label">复习题数</span>
                </div>
                <div class="summary-item">
                    <span class="summary-value">${totalAdded}</span>
                    <span class="summary-label">新增错题</span>
                </div>
            </div>
            <div class="calendar-legend">
                <span>学习强度：</span>
                <div class="legend-items">
                    <div class="legend-item"><div class="legend-color" style="background: #ebedf0;"></div><span>无</span></div>
                    <div class="legend-item"><div class="legend-color" style="background: #9be9a8;"></div><span>少</span></div>
                    <div class="legend-item"><div class="legend-color" style="background: #40c463;"></div><span>中</span></div>
                    <div class="legend-item"><div class="legend-color" style="background: #30a14e;"></div><span>多</span></div>
                    <div class="legend-item"><div class="legend-color" style="background: #216e39;"></div><span>很多</span></div>
                </div>
            </div>
        `;

        container.innerHTML = html;
    }

    getCalendarColor(intensity) {
        const colors = ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'];
        return colors[Math.min(intensity, 4)];
    }

    getStudyDataForMonth(year, month) {
        const data = {};

        this.reviewHistory.forEach(h => {
            const date = h.date.substring(0, 10);
            const [hYear, hMonth] = date.split('-').map(Number);
            if (hYear === year && hMonth === month + 1) {
                data[date] = data[date] || { reviewed: 0, added: 0, correct: 0 };
                data[date].reviewed += h.total;
                data[date].correct += h.correct;
            }
        });

        this.notes.forEach(note => {
            if (note.createdAt) {
                const date = note.createdAt.substring(0, 10);
                const [nYear, nMonth] = date.split('-').map(Number);
                if (nYear === year && nMonth === month + 1) {
                    data[date] = data[date] || { reviewed: 0, added: 0, correct: 0 };
                    data[date].added++;
                }
            }
        });

        return data;
    }

    changeCalendarMonth(delta) {
        const currentTitle = document.querySelector('.calendar-title');
        if (!currentTitle) return;

        const [year, monthPart] = currentTitle.textContent.replace('年', '-').replace('月', '').split('-');
        let newYear = parseInt(year);
        let newMonth = parseInt(monthPart) - 1 + delta;

        if (newMonth < 0) {
            newMonth = 11;
            newYear--;
        } else if (newMonth > 11) {
            newMonth = 0;
            newYear++;
        }

        const firstDay = new Date(newYear, newMonth, 1);
        const lastDay = new Date(newYear, newMonth + 1, 0);
        const daysInMonth = lastDay.getDate();
        const startDay = firstDay.getDay();

        const studyData = this.getStudyDataForMonth(newYear, newMonth);

        let html = `
            <div class="calendar-header">
                <button class="btn btn-secondary btn-sm" onclick="app.changeCalendarMonth(-1)">◀</button>
                <span class="calendar-title">${newYear}年${newMonth + 1}月</span>
                <button class="btn btn-secondary btn-sm" onclick="app.changeCalendarMonth(1)">▶</button>
            </div>
            <div class="calendar-weekdays">
                <span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span>
            </div>
            <div class="calendar-grid">
        `;

        for (let i = 0; i < startDay; i++) {
            html += '<div class="calendar-day empty"></div>';
        }

        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${newYear}-${String(newMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const data = studyData[dateStr] || { reviewed: 0, added: 0, correct: 0 };
            const intensity = Math.min(data.reviewed + data.added, 5);
            const isFuture = new Date(newYear, newMonth, day) > new Date();

            html += `
                <div class="calendar-day ${isFuture ? 'future' : ''}"
                    data-date="${dateStr}"
                    style="background-color: ${this.getCalendarColor(intensity)};">
                    <span class="day-number">${day}</span>
                    ${data.reviewed > 0 || data.added > 0 ? `
                        <div class="day-info">
                            <span class="review-count">📖${data.reviewed}</span>
                            <span class="add-count">➕${data.added}</span>
                        </div>
                    ` : ''}
                </div>
            `;
        }

        html += '</div>';

        const totalReviewed = Object.values(studyData).reduce((sum, d) => sum + d.reviewed, 0);
        const totalAdded = Object.values(studyData).reduce((sum, d) => sum + d.added, 0);
        const activeDays = Object.keys(studyData).length;

        html += `
            <div class="calendar-summary">
                <div class="summary-item">
                    <span class="summary-value">${activeDays}</span>
                    <span class="summary-label">学习天数</span>
                </div>
                <div class="summary-item">
                    <span class="summary-value">${totalReviewed}</span>
                    <span class="summary-label">复习题数</span>
                </div>
                <div class="summary-item">
                    <span class="summary-value">${totalAdded}</span>
                    <span class="summary-label">新增错题</span>
                </div>
            </div>
            <div class="calendar-legend">
                <span>学习强度：</span>
                <div class="legend-items">
                    <div class="legend-item"><div class="legend-color" style="background: #ebedf0;"></div><span>无</span></div>
                    <div class="legend-item"><div class="legend-color" style="background: #9be9a8;"></div><span>少</span></div>
                    <div class="legend-item"><div class="legend-color" style="background: #40c463;"></div><span>中</span></div>
                    <div class="legend-item"><div class="legend-color" style="background: #30a14e;"></div><span>多</span></div>
                    <div class="legend-item"><div class="legend-color" style="background: #216e39;"></div><span>很多</span></div>
                </div>
            </div>
        `;

        document.getElementById('studyCalendar').innerHTML = html;
    }

    loadStudyPlan() {
        const saved = localStorage.getItem('errorNotesStudyPlan');
        if (saved) {
            return JSON.parse(saved);
        }
        return {
            dailyGoal: 10,
            weeklyGoal: 50,
            goals: [],
            completedGoals: []
        };
    }

    saveStudyPlan() {
        localStorage.setItem('errorNotesStudyPlan', JSON.stringify(this.studyPlan));
    }

    renderStudyPlan() {
        const container = document.getElementById('studyPlanContainer');
        if (!container) return;

        if (!this.studyPlan) {
            this.studyPlan = this.loadStudyPlan();
        }

        const today = new Date().toDateString();
        const todayReviewed = this.reviewHistory.find(h => h.date.startsWith(today))?.total || 0;
        const todayAdded = this.notes.filter(n => n.createdAt?.startsWith(today)).length;

        const weeklyData = this.getWeeklyData();

        let html = `
            <div class="plan-stats">
                <div class="plan-stat-item">
                    <div class="plan-stat-value">${todayReviewed}/${this.studyPlan.dailyGoal}</div>
                    <div class="plan-stat-label">今日复习进度</div>
                    <div class="plan-stat-bar">
                        <div class="plan-stat-fill" style="width: ${Math.min((todayReviewed / this.studyPlan.dailyGoal) * 100, 100)}%;"></div>
                    </div>
                </div>
                <div class="plan-stat-item">
                    <div class="plan-stat-value">${weeklyData.reviewed}/${this.studyPlan.weeklyGoal}</div>
                    <div class="plan-stat-label">本周复习进度</div>
                    <div class="plan-stat-bar">
                        <div class="plan-stat-fill" style="width: ${Math.min((weeklyData.reviewed / this.studyPlan.weeklyGoal) * 100, 100)}%;"></div>
                    </div>
                </div>
            </div>

            <div class="plan-goals">
                <h4>我的学习目标</h4>
                <div class="goal-list" id="goalList">
                    ${this.studyPlan.goals.length > 0 ? this.renderGoals() : '<div class="no-data">暂无目标，添加一个吧！</div>'}
                </div>
                <button class="btn btn-primary" onclick="app.addGoal()">➕ 添加目标</button>
            </div>

            <div class="plan-settings">
                <h4>目标设置</h4>
                <div class="settings-row">
                    <label>每日复习目标：</label>
                    <input type="number" id="dailyGoalInput" value="${this.studyPlan.dailyGoal}" min="1" max="100">
                    <button class="btn btn-secondary btn-sm" onclick="app.updateDailyGoal()">保存</button>
                </div>
                <div class="settings-row">
                    <label>每周复习目标：</label>
                    <input type="number" id="weeklyGoalInput" value="${this.studyPlan.weeklyGoal}" min="1" max="500">
                    <button class="btn btn-secondary btn-sm" onclick="app.updateWeeklyGoal()">保存</button>
                </div>
            </div>
        `;

        container.innerHTML = html;
    }

    getWeeklyData() {
        const now = new Date();
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - now.getDay());
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 7);

        let reviewed = 0;
        let added = 0;

        this.reviewHistory.forEach(h => {
            const date = new Date(h.date);
            if (date >= startOfWeek && date < endOfWeek) {
                reviewed += h.total;
            }
        });

        this.notes.forEach(n => {
            if (n.createdAt) {
                const date = new Date(n.createdAt);
                if (date >= startOfWeek && date < endOfWeek) {
                    added++;
                }
            }
        });

        return { reviewed, added };
    }

    renderGoals() {
        return this.studyPlan.goals.map((goal, index) => `
            <div class="goal-item">
                <div class="goal-checkbox">
                    <input type="checkbox" ${this.studyPlan.completedGoals.includes(index) ? 'checked' : ''}
                        onchange="app.toggleGoalComplete(${index})">
                </div>
                <div class="goal-content">
                    <div class="goal-title">${goal.title}</div>
                    <div class="goal-desc">${goal.description}</div>
                    <div class="goal-meta">
                        <span class="goal-date">📅 ${goal.targetDate}</span>
                        <span class="goal-category">🏷️ ${goal.category}</span>
                    </div>
                </div>
                <button class="btn btn-danger btn-sm" onclick="app.deleteGoal(${index})">删除</button>
            </div>
        `).join('');
    }

    addGoal() {
        const title = prompt('目标标题：');
        if (!title) return;

        const description = prompt('目标描述：');
        const targetDate = prompt('目标日期（YYYY-MM-DD）：');
        const category = prompt('目标分类（如：错题积累、复习计划等）：');

        this.studyPlan.goals.push({
            title,
            description: description || '',
            targetDate: targetDate || new Date().toISOString().split('T')[0],
            category: category || '学习',
            createdAt: new Date().toISOString()
        });

        this.saveStudyPlan();
        this.renderStudyPlan();
        this.showToast('目标已添加', 'success');
    }

    toggleGoalComplete(index) {
        const completedIndex = this.studyPlan.completedGoals.indexOf(index);
        if (completedIndex === -1) {
            this.studyPlan.completedGoals.push(index);
            this.showToast('🎉 目标完成！', 'success');
        } else {
            this.studyPlan.completedGoals.splice(completedIndex, 1);
        }
        this.saveStudyPlan();
        this.renderStudyPlan();
    }

    deleteGoal(index) {
        if (confirm('确定删除这个目标吗？')) {
            this.studyPlan.goals.splice(index, 1);
            this.studyPlan.completedGoals = this.studyPlan.completedGoals.filter(i => i !== index);
            this.studyPlan.completedGoals = this.studyPlan.completedGoals.map(i => i > index ? i - 1 : i);
            this.saveStudyPlan();
            this.renderStudyPlan();
            this.showToast('目标已删除', 'success');
        }
    }

    updateDailyGoal() {
        const value = parseInt(document.getElementById('dailyGoalInput').value);
        if (value >= 1 && value <= 100) {
            this.studyPlan.dailyGoal = value;
            this.saveStudyPlan();
            this.renderStudyPlan();
            this.showToast('每日目标已更新', 'success');
        } else {
            this.showToast('请输入1-100之间的数字', 'error');
        }
    }

    updateWeeklyGoal() {
        const value = parseInt(document.getElementById('weeklyGoalInput').value);
        if (value >= 1 && value <= 500) {
            this.studyPlan.weeklyGoal = value;
            this.saveStudyPlan();
            this.renderStudyPlan();
            this.showToast('每周目标已更新', 'success');
        } else {
            this.showToast('请输入1-500之间的数字', 'error');
        }
    }

    loadTheme() {
        const saved = localStorage.getItem('errorNotesTheme');
        return saved === 'dark';
    }

    saveTheme() {
        localStorage.setItem('errorNotesTheme', this.isDarkMode ? 'dark' : 'light');
    }

    applyTheme() {
        if (this.isDarkMode) {
            document.documentElement.classList.add('dark-mode');
        } else {
            document.documentElement.classList.remove('dark-mode');
        }
    }

    toggleTheme() {
        this.isDarkMode = !this.isDarkMode;
        this.applyTheme();
        this.saveTheme();
        const btn = document.getElementById('themeToggle');
        if (btn) {
            btn.innerHTML = this.isDarkMode ? '☀️' : '🌙';
        }
    }

    loadReviewHistory() {
        const saved = localStorage.getItem('errorNotesHistory');
        if (saved) {
            return JSON.parse(saved);
        }
        return [];
    }

    saveReviewHistory() {
        localStorage.setItem('errorNotesHistory', JSON.stringify(this.reviewHistory));
    }

    addReviewHistory(session) {
        this.reviewHistory.unshift(session);
        if (this.reviewHistory.length > 50) {
            this.reviewHistory = this.reviewHistory.slice(0, 50);
        }
        this.saveReviewHistory();
        this.renderReviewHistory();
    }

    renderReviewHistory() {
        const container = document.getElementById('historyList');
        if (!container) return;

        if (this.reviewHistory.length === 0) {
            container.innerHTML = '<div class="no-data">暂无复习记录</div>';
            return;
        }

        container.innerHTML = this.reviewHistory.map(record => {
            const date = new Date(record.date);
            const dateStr = date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
            return `
                <div class="history-item">
                    <div class="history-info">
                        <span class="history-date">${dateStr}</span>
                        <span class="history-stats">${record.total}题 | 正确率 <strong>${record.accuracy}%</strong></span>
                    </div>
                    <div class="history-detail">
                        <span class="correct-text">✓ ${record.correct}</span>
                        <span class="wrong-text">✗ ${record.wrong}</span>
                    </div>
                </div>
            `;
        }).join('');
    }

    initAudio() {
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    playSound(type) {
        this.initAudio();
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        if (type === 'correct') {
            oscillator.frequency.setValueAtTime(523.25, this.audioContext.currentTime);
            oscillator.frequency.setValueAtTime(659.25, this.audioContext.currentTime + 0.1);
            gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.3);
            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + 0.3);
        } else if (type === 'wrong') {
            oscillator.frequency.setValueAtTime(200, this.audioContext.currentTime);
            oscillator.frequency.setValueAtTime(150, this.audioContext.currentTime + 0.1);
            gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.3);
            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + 0.3);
        }
    }

    bindKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 'Enter') {
                const submitBtn = document.getElementById('submitAnswer');
                if (submitBtn) {
                    submitBtn.click();
                }
            }
            if (e.ctrlKey && e.key === 'd') {
                e.preventDefault();
                this.toggleTheme();
            }
            if (e.ctrlKey && e.key === 'r') {
                e.preventDefault();
                this.showRandomQuestion();
            }
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal').forEach(m => m.style.display = 'none');
            }
        });
    }

    loadNotes() {
        const saved = localStorage.getItem('errorNotes');
        if (saved) {
            return JSON.parse(saved);
        }
        return this.getMockData();
    }

    saveNotes() {
        localStorage.setItem('errorNotes', JSON.stringify(this.notes));
    }

    exportNotes() {
        const data = {
            version: '1.0',
            exportDate: new Date().toISOString(),
            notes: this.notes
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `error-notes-${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.json`;
        a.click();
        URL.revokeObjectURL(url);
        this.showToast('数据导出成功！', 'success');
    }

    importNotes(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if (data.notes && Array.isArray(data.notes)) {
                    if (confirm(`将导入 ${data.notes.length} 道错题，是否继续？`)) {
                        const newNotes = data.notes.map(note => ({
                            ...note,
                            id: Date.now() + Math.random()
                        }));
                        this.notes = [...this.notes, ...newNotes];
                        this.saveNotes();
                        this.updateStats();
                        this.renderManageList();
                        this.showToast(`成功导入 ${newNotes.length} 道错题！`, 'success');
                    }
                } else {
                    this.showToast('文件格式不正确', 'error');
                }
            } catch (err) {
                this.showToast('导入失败：文件格式错误', 'error');
            }
        };
        reader.readAsText(file);
    }

    getMockData() {
        return [
            {
                id: 1,
                question: '以下代码的输出是什么？\n\nconsole.log(typeof null)',
                wrongAnswer: '"null"',
                correctAnswer: '"object"',
                reason: '在JavaScript中，typeof null返回"object"是一个历史遗留的bug，从JavaScript诞生以来就存在。这是因为在JavaScript最初的实现中，null被认为是一个空的对象指针。',
                category: 'JavaScript',
                difficulty: 'medium',
                createdAt: new Date().toISOString()
            },
            {
                id: 2,
                question: 'Python中，list.sort()和sorted(list)有什么区别？',
                wrongAnswer: '没有区别，都是对列表进行排序',
                correctAnswer: 'list.sort()是原地排序，直接修改原列表并返回None；sorted(list)返回一个新的排序后的列表，原列表保持不变。',
                reason: '需要区分原地操作和返回新对象的操作。sort()方法会修改原列表，而sorted()函数返回新列表。',
                category: 'Python',
                difficulty: 'easy',
                createdAt: new Date().toISOString()
            },
            {
                id: 3,
                question: '以下代码的时间复杂度是多少？\n\nfor (int i = 0; i < n; i++) {\n    for (int j = i; j < n; j++) {\n        // O(1)操作\n    }\n}',
                wrongAnswer: 'O(n)',
                correctAnswer: 'O(n²)',
                reason: '外层循环执行n次，内层循环对于第i次外层循环执行(n-i)次。总次数为n + (n-1) + (n-2) + ... + 1 = n(n+1)/2，所以时间复杂度是O(n²)。',
                category: '算法',
                difficulty: 'medium',
                createdAt: new Date().toISOString()
            },
            {
                id: 4,
                question: 'SQL语句中，LEFT JOIN和INNER JOIN的区别是什么？',
                wrongAnswer: '没有区别，都是连接两个表',
                correctAnswer: 'INNER JOIN只返回两个表中匹配的行；LEFT JOIN返回左表的所有行，以及右表中匹配的行，如果右表没有匹配则返回NULL。',
                reason: '需要理解不同类型JOIN的语义。LEFT JOIN保留左表的所有记录，而INNER JOIN只保留两边都匹配的记录。',
                category: '数据库',
                difficulty: 'easy',
                createdAt: new Date().toISOString()
            },
            {
                id: 5,
                question: 'JavaScript中，var、let和const的区别？',
                wrongAnswer: '都一样，只是写法不同',
                correctAnswer: 'var是函数作用域，存在变量提升；let是块级作用域，不会提升；const也是块级作用域，声明后不能重新赋值。',
                reason: 'ES6引入了let和const来解决var的作用域问题。let和const是块级作用域，而var是函数作用域。',
                category: 'JavaScript',
                difficulty: 'easy',
                createdAt: new Date().toISOString()
            },
            {
                id: 6,
                question: 'TCP三次握手的过程是什么？',
                wrongAnswer: '客户端发送SYN，服务器返回ACK，连接建立',
                correctAnswer: '1. 客户端发送SYN；2. 服务器返回SYN+ACK；3. 客户端发送ACK。三次握手完成后连接建立。',
                reason: 'TCP三次握手需要确认双方的发送和接收能力。第一次确认服务器能收到客户端的消息，第二次确认服务器能发送且客户端能接收，第三次确认客户端能发送且服务器能接收。',
                category: '网络',
                difficulty: 'medium',
                createdAt: new Date().toISOString()
            }
        ];
    }

    bindEvents() {
        this.bindTabEvents();
        this.bindAddForm();
        this.bindSearch();
        this.bindReview();
        this.bindManage();
        this.bindModals();
    }

    bindTabEvents() {
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
                e.target.classList.add('active');
                document.getElementById(e.target.dataset.tab).classList.add('active');
                
                if (e.target.dataset.tab === 'search') {
                    this.renderSearchResults();
                }
            });
        });
    }

    bindAddForm() {
        document.getElementById('addForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const note = {
                id: Date.now(),
                question: formData.get('question'),
                wrongAnswer: formData.get('wrongAnswer'),
                correctAnswer: formData.get('correctAnswer'),
                reason: formData.get('reason'),
                category: formData.get('category'),
                difficulty: formData.get('difficulty'),
                createdAt: new Date().toISOString(),
                isFavorite: false
            };
            this.notes.push(note);
            this.saveNotes();
            this.updateStats();
            this.renderManageList();
            e.target.reset();
            this.clearFormAutoSave();
            this.showToast('错题添加成功！', 'success');
        });

        ['question', 'wrongAnswer', 'correctAnswer', 'reason'].forEach(field => {
            const el = document.querySelector(`[name="${field}"]`);
            if (el) {
                el.addEventListener('input', () => {
                    this.autoSaveForm(field, el.value);
                });
            }
        });
    }

    restoreFormAutoSave() {
        ['question', 'wrongAnswer', 'correctAnswer', 'reason'].forEach(field => {
            const el = document.querySelector(`#addForm [name="${field}"]`);
            if (el) {
                const saved = this.getAutoSavedForm(field);
                if (saved) el.value = saved;
            }
        });
    }

    bindSearch() {
        document.getElementById('searchBtn').addEventListener('click', () => {
            this.renderSearchResults();
        });

        document.getElementById('searchInput').addEventListener('keyup', (e) => {
            if (e.key === 'Enter') {
                this.renderSearchResults();
            }
        });

        document.getElementById('categoryFilter').addEventListener('change', () => {
            this.renderSearchResults();
        });
    }

    renderSearchResults() {
        const keyword = document.getElementById('searchInput').value.toLowerCase();
        const category = document.getElementById('categoryFilter').value;
        
        let filtered = this.notes;
        
        if (category) {
            filtered = filtered.filter(n => n.category === category);
        }
        
        if (keyword) {
            filtered = filtered.filter(n => 
                n.question.toLowerCase().includes(keyword) ||
                n.wrongAnswer.toLowerCase().includes(keyword) ||
                n.correctAnswer.toLowerCase().includes(keyword) ||
                n.reason.toLowerCase().includes(keyword)
            );
        }

        const container = document.getElementById('searchResults');
        
        if (filtered.length === 0) {
            container.innerHTML = '<div class="no-data">没有找到匹配的错题</div>';
            return;
        }

        container.innerHTML = filtered.map(note => `
            <div class="question-card">
                <div class="meta">
                    <span class="tag">${note.category}</span>
                    <span class="difficulty ${note.difficulty}">${this.getDifficultyLabel(note.difficulty)}</span>
                </div>
                <h3>${note.question.substring(0, 100)}${note.question.length > 100 ? '...' : ''}</h3>
                <button class="btn btn-secondary" onclick="app.showDetail(${note.id})">查看详情</button>
            </div>
        `).join('');
    }

    showDetail(id) {
        const note = this.notes.find(n => n.id === id);
        if (!note) return;

        const relations = this.getRelatedQuestions(id);
        const personalNotes = note.personalNotes || '';

        const modal = document.getElementById('detailModal');
        document.getElementById('modalBody').innerHTML = `
            <h3>错题详情</h3>
            <div class="meta" style="margin-bottom: 20px;">
                <span class="tag">${note.category}</span>
                <span class="difficulty ${note.difficulty}">${this.getDifficultyLabel(note.difficulty)}</span>
                ${note.isFavorite ? '<span class="favorite-tag">⭐ 已收藏</span>' : ''}
            </div>
            <div class="info">
                <p><strong>题干：</strong>${note.question}</p>
                <p><strong>你的错误答案：</strong>${note.wrongAnswer}</p>
                <p><strong>正确答案：</strong>${note.correctAnswer}</p>
                <p><strong>错误原因：</strong>${note.reason}</p>
            </div>
            <div class="detail-actions">
                <button class="btn btn-secondary" onclick="app.toggleFavorite(${note.id})">${note.isFavorite ? '⭐ 取消收藏' : '☆ 收藏'}</button>
                <button class="btn btn-secondary" onclick="app.showRelationManager(${note.id})">🔗 关联管理 ${relations.length > 0 ? `(${relations.length})` : ''}</button>
                <button class="btn btn-secondary" onclick="app.showPersonalNotes(${note.id})">📝 笔记</button>
                <button class="btn btn-primary" onclick="app.shareNote(${note.id})">🔗 分享</button>
            </div>
            <div class="detail-relations">
                ${this.renderRelationsPanel(id)}
            </div>
            ${personalNotes ? `<div class="personal-notes-display"><strong>📝 个人笔记：</strong><p>${personalNotes}</p></div>` : ''}
        `;
        modal.style.display = 'block';
    }

    showPersonalNotes(id) {
        const note = this.notes.find(n => n.id === id);
        if (!note) return;
        const notes = prompt('添加个人笔记：', note.personalNotes || '');
        if (notes !== null) {
            note.personalNotes = notes;
            this.saveNotes();
            this.showDetail(id);
            this.showToast('笔记已保存', 'success');
        }
    }

    shareNote(id) {
        const note = this.notes.find(n => n.id === id);
        if (!note) return;

        const shareData = {
            title: '编程错题本 - 错题分享',
            text: `【错题分享】\n\n分类：${note.category}\n难度：${this.getDifficultyLabel(note.difficulty)}\n\n题干：${note.question.substring(0, 50)}${note.question.length > 50 ? '...' : ''}\n\n正确答案：${note.correctAnswer.substring(0, 30)}${note.correctAnswer.length > 30 ? '...' : ''}`
        };

        if (navigator.share) {
            navigator.share(shareData).then(() => {
                this.showToast('分享成功！', 'success');
            }).catch(() => {
                this.copyShareLink(note);
            });
        } else {
            this.copyShareLink(note);
        }
    }

    copyShareLink(note) {
        const shareText = `【编程错题本】\n\n分类：${note.category}\n难度：${this.getDifficultyLabel(note.difficulty)}\n\n题干：${note.question}\n\n你的错误答案：${note.wrongAnswer}\n\n正确答案：${note.correctAnswer}\n\n错误原因：${note.reason}`;

        navigator.clipboard.writeText(shareText).then(() => {
            this.showToast('📋 分享内容已复制到剪贴板！', 'success');
        }).catch(() => {
            const textarea = document.createElement('textarea');
            textarea.value = shareText;
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);
            this.showToast('📋 分享内容已复制到剪贴板！', 'success');
        });
    }

    getDifficultyLabel(difficulty) {
        const labels = {
            easy: '简单',
            medium: '中等',
            hard: '困难'
        };
        return labels[difficulty] || difficulty;
    }

    bindReview() {
        document.getElementById('startReview').addEventListener('click', () => {
            this.startReview();
        });

        document.getElementById('resetReview').addEventListener('click', () => {
            this.resetReview();
        });
    }

    startReview() {
        if (this.notes.length === 0) {
            this.showToast('请先添加错题！', 'error');
            return;
        }

        this.reviewQueue = [...this.notes].sort(() => Math.random() - 0.5);
        this.currentReviewIndex = 0;
        this.reviewedCount = 0;
        this.correctCount = 0;
        this.renderReviewQuestion();
    }

    renderReviewQuestion() {
        const area = document.getElementById('reviewArea');
        const total = this.reviewQueue.length;
        const current = this.currentReviewIndex + 1;
        const progressPercent = Math.round((this.currentReviewIndex / total) * 100);

        if (this.currentReviewIndex >= this.reviewQueue.length) {
            const accuracy = this.reviewedCount > 0 ? Math.round((this.correctCount / this.reviewedCount) * 100) : 0;

            this.addReviewHistory({
                date: new Date().toISOString(),
                total: this.reviewedCount,
                correct: this.correctCount,
                wrong: this.reviewedCount - this.correctCount,
                accuracy: accuracy
            });

            area.innerHTML = `
                <div style="text-align: center; padding: 50px;">
                    <h3>🎉 复习完成！</h3>
                    <p style="margin: 20px 0;">共复习 ${this.reviewedCount} 道错题</p>
                    <p>正确率：<strong style="color: ${accuracy >= 60 ? '#52c41a' : '#ff4d4f'};">${accuracy}%</strong></p>
                    <div class="progress-bar" style="margin-top: 20px;">
                        <div class="progress-fill" style="width: 100%; background: ${accuracy >= 60 ? '#52c41a' : '#ff4d4f'};"></div>
                    </div>
                </div>
            `;
            this.updateReviewStats();
            return;
        }

        const note = this.reviewQueue[this.currentReviewIndex];
        area.innerHTML = `
            <div class="review-progress">
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${progressPercent}%;"></div>
                </div>
                <span class="progress-text">${current} / ${total}</span>
            </div>
            <div class="question-card">
                <div class="meta">
                    <span class="tag">${note.category}</span>
                    <span class="difficulty ${note.difficulty}">${this.getDifficultyLabel(note.difficulty)}</span>
                </div>
                <h3>${note.question}</h3>
                <div class="answer-area">
                    <textarea id="userAnswer" placeholder="请输入你的答案..."></textarea>
                </div>
                <button id="submitAnswer" class="btn btn-primary" style="margin-top: 20px;">提交答案</button>
            </div>
        `;

        document.getElementById('submitAnswer').addEventListener('click', () => {
            this.checkAnswer();
        });

        document.getElementById('userAnswer').addEventListener('keyup', (e) => {
            if (e.key === 'Enter' && e.ctrlKey) {
                this.checkAnswer();
            }
        });

        this.updateReviewStats();
    }

    checkAnswer() {
        const userAnswer = document.getElementById('userAnswer').value.trim();
        const note = this.reviewQueue[this.currentReviewIndex];

        let isCorrect = false;
        if (userAnswer.toLowerCase() === note.correctAnswer.toLowerCase()) {
            isCorrect = true;
            this.correctCount++;
            this.playSound('correct');
        } else {
            this.playSound('wrong');
        }
        this.reviewedCount++;

        const area = document.getElementById('reviewArea');
        area.innerHTML = `
            <div class="question-card">
                <div class="meta">
                    <span class="tag">${note.category}</span>
                    <span class="difficulty ${note.difficulty}">${this.getDifficultyLabel(note.difficulty)}</span>
                </div>
                <h3>${note.question}</h3>
                <div class="result-card ${isCorrect ? 'correct' : 'wrong'}">
                    <h4>${isCorrect ? '✅ 回答正确！' : '❌ 回答错误'}</h4>
                    <div class="info"><strong>你的答案：</strong>${userAnswer || '(未作答)'}</div>
                    <div class="info"><strong>正确答案：</strong>${note.correctAnswer}</div>
                    <div class="info"><strong>错误原因：</strong>${note.reason}</div>
                </div>
                <button id="nextQuestion" class="btn btn-primary" style="margin-top: 20px;">
                    ${this.currentReviewIndex < this.reviewQueue.length - 1 ? '下一题' : '查看结果'}
                </button>
            </div>
        `;

        document.getElementById('nextQuestion').addEventListener('click', () => {
            this.currentReviewIndex++;
            this.renderReviewQuestion();
        });

        this.updateReviewStats();
    }

    updateReviewStats() {
        document.getElementById('remainingCount').textContent = Math.max(0, this.reviewQueue.length - this.currentReviewIndex);
        document.getElementById('reviewedCount').textContent = this.reviewedCount;
        const accuracy = this.reviewedCount > 0 ? Math.round((this.correctCount / this.reviewedCount) * 100) : 0;
        document.getElementById('accuracy').textContent = `${accuracy}%`;
    }

    resetReview() {
        this.currentReviewIndex = 0;
        this.reviewQueue = [];
        this.reviewedCount = 0;
        this.correctCount = 0;
        document.getElementById('reviewArea').innerHTML = '<div class="no-data">请先添加错题开始复习</div>';
        this.updateReviewStats();
    }

    bindManage() {
        document.getElementById('clearAll').addEventListener('click', () => {
            if (confirm('确定要清空所有错题吗？此操作不可撤销！')) {
                this.notes = [];
                this.saveNotes();
                this.updateStats();
                this.renderManageList();
                this.showToast('已清空所有错题', 'success');
            }
        });
    }

    renderManageList() {
        const container = document.getElementById('manageList');

        if (this.notes.length === 0) {
            container.innerHTML = '<div class="no-data">暂无错题，去添加吧！</div>';
            return;
        }

        container.innerHTML = this.notes.map(note => `
            <div class="manage-item ${note.isFavorite ? 'favorite-item' : ''}">
                <div class="manage-checkbox">
                    <input type="checkbox" id="select-${note.id}"
                        ${this.selectedNotes.includes(note.id) ? 'checked' : ''}
                        onchange="app.toggleNoteSelection(${note.id})">
                </div>
                <div class="content">
                    <h4>${note.question.substring(0, 50)}${note.question.length > 50 ? '...' : ''}</h4>
                    <p>${note.category} - ${this.getDifficultyLabel(note.difficulty)} ${note.isFavorite ? '⭐' : ''}</p>
                </div>
                <div class="actions">
                    <button class="btn btn-icon" onclick="app.toggleFavorite(${note.id})" title="收藏">${note.isFavorite ? '⭐' : '☆'}</button>
                    <button class="btn btn-secondary" onclick="app.editNote(${note.id})">编辑</button>
                    <button class="btn btn-danger" onclick="app.deleteNote(${note.id})">删除</button>
                </div>
            </div>
        `).join('');
    }

    toggleNoteSelection(id) {
        const index = this.selectedNotes.indexOf(id);
        if (index === -1) {
            this.selectedNotes.push(id);
        } else {
            this.selectedNotes.splice(index, 1);
        }
        this.updateBatchButtons();
    }

    toggleSelectAll() {
        if (this.selectedNotes.length === this.notes.length) {
            this.selectedNotes = [];
        } else {
            this.selectedNotes = this.notes.map(n => n.id);
        }
        this.renderManageList();
        this.updateBatchButtons();
    }

    updateBatchButtons() {
        const batchDeleteBtn = document.getElementById('batchDeleteBtn');
        const selectAllBtn = document.getElementById('selectAllBtn');
        if (batchDeleteBtn) {
            batchDeleteBtn.style.display = this.selectedNotes.length > 0 ? 'inline-block' : 'none';
        }
        if (selectAllBtn) {
            selectAllBtn.textContent = this.selectedNotes.length === this.notes.length ? '取消全选' : '全选';
        }
    }

    batchDelete() {
        if (this.selectedNotes.length === 0) {
            this.showToast('请先选择要删除的错题', 'error');
            return;
        }
        if (confirm(`确定要删除选中的 ${this.selectedNotes.length} 道错题吗？`)) {
            this.notes = this.notes.filter(n => !this.selectedNotes.includes(n.id));
            this.saveNotes();
            this.selectedNotes = [];
            this.updateStats();
            this.renderManageList();
            this.showToast('批量删除成功', 'success');
        }
    }

    editNote(id) {
        const note = this.notes.find(n => n.id === id);
        if (!note) return;

        const form = document.getElementById('editForm');
        form.elements['id'].value = note.id;
        form.elements['question'].value = note.question;
        form.elements['wrongAnswer'].value = note.wrongAnswer;
        form.elements['correctAnswer'].value = note.correctAnswer;
        form.elements['reason'].value = note.reason;
        form.elements['category'].value = note.category;
        form.elements['difficulty'].value = note.difficulty;

        document.getElementById('editModal').style.display = 'block';
    }

    deleteNote(id) {
        if (confirm('确定要删除这道错题吗？')) {
            this.notes = this.notes.filter(n => n.id !== id);
            this.saveNotes();
            this.updateStats();
            this.renderManageList();
            this.showToast('错题已删除', 'success');
        }
    }

    bindModals() {
        document.querySelectorAll('.close').forEach(close => {
            close.addEventListener('click', () => {
                document.querySelectorAll('.modal').forEach(m => m.style.display = 'none');
            });
        });

        window.addEventListener('click', (e) => {
            document.querySelectorAll('.modal').forEach(modal => {
                if (e.target === modal) {
                    modal.style.display = 'none';
                }
            });
        });

        document.getElementById('editForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const id = parseInt(formData.get('id'));
            const index = this.notes.findIndex(n => n.id === id);
            
            if (index !== -1) {
                this.notes[index] = {
                    ...this.notes[index],
                    question: formData.get('question'),
                    wrongAnswer: formData.get('wrongAnswer'),
                    correctAnswer: formData.get('correctAnswer'),
                    reason: formData.get('reason'),
                    category: formData.get('category'),
                    difficulty: formData.get('difficulty')
                };
                this.saveNotes();
                this.updateStats();
                this.renderManageList();
                document.getElementById('editModal').style.display = 'none';
                this.showToast('错题已更新', 'success');
            }
        });

        document.getElementById('cancelEdit').addEventListener('click', () => {
            document.getElementById('editModal').style.display = 'none';
        });
    }

    updateStats() {
        document.getElementById('totalCount').textContent = this.notes.length;
    }

    showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.remove();
        }, 3000);
    }

    loadDailyGoal() {
        const saved = localStorage.getItem('errorNotesDailyGoal');
        if (saved) {
            const data = JSON.parse(saved);
            const today = new Date().toDateString();
            if (data.date === today) {
                return data;
            }
        }
        return { date: new Date().toDateString(), target: 10, completed: 0 };
    }

    saveDailyGoal() {
        localStorage.setItem('errorNotesDailyGoal', JSON.stringify(this.dailyGoal));
    }

    setDailyGoal(target) {
        this.dailyGoal.target = target;
        this.dailyGoal.completed = 0;
        this.dailyGoal.date = new Date().toDateString();
        this.saveDailyGoal();
        this.updateDailyGoalUI();
    }

    updateDailyGoalProgress(correct) {
        const today = new Date().toDateString();
        if (this.dailyGoal.date !== today) {
            this.dailyGoal.date = today;
            this.dailyGoal.completed = 0;
        }
        if (correct) {
            this.dailyGoal.completed++;
        }
        this.saveDailyGoal();
        this.updateDailyGoalUI();
    }

    updateDailyGoalUI() {
        const el = document.getElementById('dailyGoalProgress');
        if (!el) return;
        const percent = Math.min(100, Math.round((this.dailyGoal.completed / this.dailyGoal.target) * 100));
        el.innerHTML = `
            <div class="goal-header">
                <span>今日目标: ${this.dailyGoal.completed} / ${this.dailyGoal.target}</span>
                <button class="btn-link" onclick="app.showGoalSetting()">设置</button>
            </div>
            <div class="goal-bar">
                <div class="goal-fill" style="width: ${percent}%; background: ${percent >= 100 ? '#52c41a' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'};"></div>
            </div>
            <div class="goal-percent">${percent}%</div>
        `;
    }

    showGoalSetting() {
        const target = prompt('设置每日复习目标（题数）:', this.dailyGoal.target);
        if (target && !isNaN(target) && parseInt(target) > 0) {
            this.setDailyGoal(parseInt(target));
            this.showToast('目标已更新！', 'success');
        }
    }

    loadSpacedRepetitionData() {
        const saved = localStorage.getItem('errorNotesSpacedRepetition');
        return saved ? JSON.parse(saved) : {};
    }

    saveSpacedRepetitionData() {
        localStorage.setItem('errorNotesSpacedRepetition', JSON.stringify(this.spacedRepetitionData));
    }

    getNextReviewDate(noteId) {
        const data = this.spacedRepetitionData[noteId];
        if (!data) return new Date();
        const intervals = [1, 3, 7, 14, 30];
        const nextInterval = intervals[Math.min(data.level, intervals.length - 1)];
        return new Date(data.lastReview.getTime() + nextInterval * 24 * 60 * 60 * 1000);
    }

    updateSpacedRepetition(noteId, isCorrect) {
        if (!this.spacedRepetitionData[noteId]) {
            this.spacedRepetitionData[noteId] = { level: 0, lastReview: null, correctCount: 0, wrongCount: 0 };
        }
        const data = this.spacedRepetitionData[noteId];
        data.lastReview = new Date().toISOString();
        if (isCorrect) {
            data.correctCount++;
            data.level = Math.min(data.level + 1, 4);
        } else {
            data.wrongCount++;
            data.level = 0;
        }
        this.saveSpacedRepetitionData();
    }

    getNotesForSpacedReview() {
        const today = new Date();
        return this.notes.filter(note => {
            const nextDate = this.getNextReviewDate(note.id);
            return nextDate <= today;
        });
    }

    startSpacedReview() {
        const dueNotes = this.getNotesForSpacedReview();
        if (dueNotes.length === 0) {
            const allNotes = [...this.notes].sort(() => Math.random() - 0.5);
            this.reviewQueue = allNotes.slice(0, 5);
            this.showToast('今日复习已完成，随机抽取5题巩固练习', 'success');
        } else {
            this.reviewQueue = [...dueNotes].sort(() => Math.random() - 0.5);
        }
        this.currentReviewIndex = 0;
        this.reviewedCount = 0;
        this.correctCount = 0;
        this.renderReviewQuestion();
    }

    loadFormAutoSave() {
        const saved = localStorage.getItem('errorNotesFormAutoSave');
        return saved ? JSON.parse(saved) : {};
    }

    saveFormAutoSave() {
        localStorage.setItem('errorNotesFormAutoSave', JSON.stringify(this.formAutoSave));
    }

    autoSaveForm(field, value) {
        this.formAutoSave[field] = value;
        this.saveFormAutoSave();
    }

    getAutoSavedForm(field) {
        return this.formAutoSave[field] || '';
    }

    clearFormAutoSave() {
        this.formAutoSave = {};
        this.saveFormAutoSave();
    }

    loadCollections() {
        const saved = localStorage.getItem('errorNotesCollections');
        return saved ? JSON.parse(saved) : [];
    }

    saveCollections() {
        localStorage.setItem('errorNotesCollections', JSON.stringify(this.collections));
    }

    createCollection(name, description = '') {
        const collection = {
            id: Date.now(),
            name,
            description,
            noteIds: [],
            createdAt: new Date().toISOString()
        };
        this.collections.push(collection);
        this.saveCollections();
        this.renderCollections();
        this.showToast(`收藏夹 "${name}" 已创建`, 'success');
        return collection;
    }

    deleteCollection(id) {
        this.collections = this.collections.filter(c => c.id !== id);
        this.saveCollections();
        this.renderCollections();
        this.showToast('收藏夹已删除', 'success');
    }

    addToCollection(collectionId, noteId) {
        const collection = this.collections.find(c => c.id === collectionId);
        if (collection && !collection.noteIds.includes(noteId)) {
            collection.noteIds.push(noteId);
            this.saveCollections();
            this.showToast('已添加到收藏夹', 'success');
        }
    }

    removeFromCollection(collectionId, noteId) {
        const collection = this.collections.find(c => c.id === collectionId);
        if (collection) {
            collection.noteIds = collection.noteIds.filter(id => id !== noteId);
            this.saveCollections();
        }
    }

    renderCollections() {
        const container = document.getElementById('collectionsList');
        if (!container) return;

        if (this.collections.length === 0) {
            container.innerHTML = '<div class="no-data">暂无收藏夹</div>';
            return;
        }

        container.innerHTML = this.collections.map(col => {
            const notes = this.notes.filter(n => col.noteIds.includes(n.id));
            return `
                <div class="collection-item">
                    <div class="collection-header">
                        <h4>${col.name}</h4>
                        <span class="collection-count">${notes.length}题</span>
                    </div>
                    ${col.description ? `<p class="collection-desc">${col.description}</p>` : ''}
                    <div class="collection-actions">
                        <button class="btn btn-secondary btn-sm" onclick="app.reviewCollection(${col.id})">复习</button>
                        <button class="btn btn-secondary btn-sm" onclick="app.viewCollection(${col.id})">查看</button>
                        <button class="btn btn-danger btn-sm" onclick="app.deleteCollection(${col.id})">删除</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    viewCollection(id) {
        const collection = this.collections.find(c => c.id === id);
        if (!collection) return;
        const notes = this.notes.filter(n => collection.noteIds.includes(n.id));
        if (notes.length === 0) {
            this.showToast('收藏夹为空', 'error');
            return;
        }
        this.reviewQueue = [...notes].sort(() => Math.random() - 0.5);
        this.currentReviewIndex = 0;
        this.reviewedCount = 0;
        this.correctCount = 0;
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        document.querySelector('[data-tab="review"]').classList.add('active');
        document.getElementById('review').classList.add('active');
        this.renderReviewQuestion();
        this.showToast(`开始复习收藏夹「${collection.name}」`, 'success');
    }

    reviewCollection(id) {
        this.viewCollection(id);
    }

    createCollectionFromInput() {
        const name = document.getElementById('newCollectionName').value.trim();
        const desc = document.getElementById('newCollectionDesc').value.trim();
        if (!name) {
            this.showToast('请输入收藏夹名称', 'error');
            return;
        }
        this.createCollection(name, desc);
        document.getElementById('newCollectionName').value = '';
        document.getElementById('newCollectionDesc').value = '';
    }

    createPathFromInput() {
        const name = document.getElementById('newPathName').value.trim();
        const desc = document.getElementById('newPathDesc').value.trim();
        if (!name) {
            this.showToast('请输入路线名称', 'error');
            return;
        }
        this.createLearningPath(name, desc);
        document.getElementById('newPathName').value = '';
        document.getElementById('newPathDesc').value = '';
    }

    editLearningPath(id) {
        const path = this.learningPaths.find(p => p.id === id);
        if (!path) return;

        const name = prompt('路线名称：', path.name);
        if (name === null) return;
        const desc = prompt('路线描述：', path.description);

        path.name = name.trim() || path.name;
        path.description = desc !== null ? desc.trim() : path.description;

        const addMore = confirm('是否添加题目到该路线？');
        if (addMore) {
            this.showAddStepToPath(path.id);
        } else {
            this.saveLearningPaths();
            this.renderLearningPaths();
            this.showToast('路线已更新', 'success');
        }
    }

    showAddStepToPath(pathId) {
        const path = this.learningPaths.find(p => p.id === pathId);
        if (!path) return;

        const otherNotes = this.notes.filter(n => !path.steps.find(s => s.noteId === n.id));
        if (otherNotes.length === 0) {
            this.showToast('所有题目都已添加', 'error');
            return;
        }

        const noteId = prompt(`选择题目ID添加到「${path.name}」：\n\n${otherNotes.map(n => `${n.id}: ${n.question.substring(0, 40)}...`).join('\n')}`);
        if (noteId) {
            const note = this.notes.find(n => n.id === parseInt(noteId));
            if (note) {
                this.addStepToPath(pathId, note.id);
                this.renderLearningPaths();
                this.showToast(`「${note.question.substring(0, 20)}...」已添加`, 'success');
            }
        }
    }

    loadLearningPaths() {
        const saved = localStorage.getItem('errorNotesLearningPaths');
        return saved ? JSON.parse(saved) : [];
    }

    saveLearningPaths() {
        localStorage.setItem('errorNotesLearningPaths', JSON.stringify(this.learningPaths));
    }

    createLearningPath(name, description = '') {
        const path = {
            id: Date.now(),
            name,
            description,
            steps: [],
            createdAt: new Date().toISOString()
        };
        this.learningPaths.push(path);
        this.saveLearningPaths();
        this.renderLearningPaths();
        this.showToast(`学习路线「${name}」已创建`, 'success');
        return path;
    }

    addStepToPath(pathId, noteId, order) {
        const path = this.learningPaths.find(p => p.id === pathId);
        if (path) {
            path.steps.push({ noteId, order: order || path.steps.length });
            path.steps.sort((a, b) => a.order - b.order);
            this.saveLearningPaths();
        }
    }

    deleteLearningPath(id) {
        this.learningPaths = this.learningPaths.filter(p => p.id !== id);
        this.saveLearningPaths();
        this.renderLearningPaths();
        this.showToast('学习路线已删除', 'success');
    }

    renderLearningPaths() {
        const container = document.getElementById('learningPathsList');
        if (!container) return;

        if (this.learningPaths.length === 0) {
            container.innerHTML = '<div class="no-data">暂未创建学习路线</div>';
            return;
        }

        container.innerHTML = this.learningPaths.map(path => {
            const completedSteps = path.steps.filter(step => {
                const sr = this.spacedRepetitionData[step.noteId];
                return sr && sr.level >= 3;
            }).length;
            const total = path.steps.length;
            const progress = total > 0 ? Math.round((completedSteps / total) * 100) : 0;
            return `
                <div class="learning-path-item">
                    <div class="path-header">
                        <h4>${path.name}</h4>
                        <span class="path-progress">${completedSteps}/${total} 完成</span>
                    </div>
                    ${path.description ? `<p class="path-desc">${path.description}</p>` : ''}
                    <div class="path-progress-bar">
                        <div class="path-progress-fill" style="width: ${progress}%;"></div>
                    </div>
                    <div class="path-actions">
                        <button class="btn btn-secondary btn-sm" onclick="app.startLearningPath(${path.id})">开始学习</button>
                        <button class="btn btn-secondary btn-sm" onclick="app.editLearningPath(${path.id})">编辑</button>
                        <button class="btn btn-danger btn-sm" onclick="app.deleteLearningPath(${path.id})">删除</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    startLearningPath(id) {
        const path = this.learningPaths.find(p => p.id === id);
        if (!path || path.steps.length === 0) {
            this.showToast('学习路线为空', 'error');
            return;
        }
        const notes = path.steps.map(step => this.notes.find(n => n.id === step.noteId)).filter(Boolean);
        if (notes.length === 0) {
            this.showToast('路线中的题目已被删除', 'error');
            return;
        }
        this.reviewQueue = notes;
        this.currentReviewIndex = 0;
        this.reviewedCount = 0;
        this.correctCount = 0;
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        document.querySelector('[data-tab="review"]').classList.add('active');
        document.getElementById('review').classList.add('active');
        this.renderReviewQuestion();
        this.showToast(`开始学习「${path.name}」`, 'success');
    }

    loadQuestionRelations() {
        const saved = localStorage.getItem('errorNotesRelations');
        return saved ? JSON.parse(saved) : {};
    }

    saveQuestionRelations() {
        localStorage.setItem('errorNotesRelations', JSON.stringify(this.questionRelations));
    }

    addRelation(noteId1, noteId2, relationType) {
        if (!this.questionRelations[noteId1]) this.questionRelations[noteId1] = [];
        if (!this.questionRelations[noteId2]) this.questionRelations[noteId2] = [];

        const relation = { noteId: noteId2, type: relationType };
        if (!this.questionRelations[noteId1].find(r => r.noteId === noteId2)) {
            this.questionRelations[noteId1].push(relation);
        }

        const reverseType = relationType === 'prerequisite' ? 'extends' :
                           relationType === 'related' ? 'related' :
                           relationType === 'extends' ? 'prerequisite' : 'related';
        const reverseRelation = { noteId: noteId1, type: reverseType };
        if (!this.questionRelations[noteId2].find(r => r.noteId === noteId1)) {
            this.questionRelations[noteId2].push(reverseRelation);
        }

        this.saveQuestionRelations();
    }

    getRelatedQuestions(noteId) {
        return this.questionRelations[noteId] || [];
    }

    getPrerequisites(noteId) {
        const relations = this.questionRelations[noteId] || [];
        return relations.filter(r => r.type === 'prerequisite').map(r => r.noteId);
    }

    getFollowUpQuestions(noteId) {
        const relations = this.questionRelations[noteId] || [];
        return relations.filter(r => r.type === 'extends').map(r => r.noteId);
    }

    renderRelationsPanel(noteId) {
        const relations = this.getRelatedQuestions(noteId);
        const prereqs = this.getPrerequisites(noteId);
        const followUps = this.getFollowUpQuestions(noteId);

        let html = '<div class="relations-panel">';

        if (prereqs.length > 0) {
            const prereqNotes = prereqs.map(id => this.notes.find(n => n.id === id)).filter(Boolean);
            html += `
                <div class="relation-group">
                    <h5>📚 前置知识 (${prereqs.length})</h5>
                    ${prereqNotes.map(n => `
                        <div class="relation-item" onclick="app.showDetail(${n.id})">
                            <span class="relation-type">前置</span>
                            <span class="relation-title">${n.question.substring(0, 30)}...</span>
                        </div>
                    `).join('')}
                </div>
            `;
        }

        if (followUps.length > 0) {
            const followUpNotes = followUps.map(id => this.notes.find(n => n.id === id)).filter(Boolean);
            html += `
                <div class="relation-group">
                    <h5>📖 延伸题目 (${followUps.length})</h5>
                    ${followUpNotes.map(n => `
                        <div class="relation-item" onclick="app.showDetail(${n.id})">
                            <span class="relation-type">延伸</span>
                            <span class="relation-title">${n.question.substring(0, 30)}...</span>
                        </div>
                    `).join('')}
                </div>
            `;
        }

        const others = relations.filter(r => r.type === 'related');
        if (others.length > 0) {
            const relatedNotes = others.map(r => this.notes.find(n => n.id === r.noteId)).filter(Boolean);
            html += `
                <div class="relation-group">
                    <h5>🔗 相关题目 (${others.length})</h5>
                    ${relatedNotes.map(n => `
                        <div class="relation-item" onclick="app.showDetail(${n.id})">
                            <span class="relation-type">相关</span>
                            <span class="relation-title">${n.question.substring(0, 30)}...</span>
                        </div>
                    `).join('')}
                </div>
            `;
        }

        if (relations.length === 0) {
            html += '<div class="no-data">暂无关联题目</div>';
        }

        html += '</div>';
        return html;
    }

    showRelationManager(noteId) {
        const note = this.notes.find(n => n.id === noteId);
        if (!note) return;

        const otherNotes = this.notes.filter(n => n.id !== noteId);
        const currentRelations = this.getRelatedQuestions(noteId);
        const currentIds = currentRelations.map(r => r.noteId);

        const modal = document.getElementById('relationModal');
        document.getElementById('relationModalBody').innerHTML = `
            <h3>管理题目关联</h3>
            <div class="current-note-info">
                <strong>当前题目：</strong>${note.question.substring(0, 50)}...
            </div>
            <div class="relation-form">
                <h4>添加关联</h4>
                <div class="form-group">
                    <label>选择关联题目</label>
                    <select id="relationNoteSelect">
                        ${otherNotes.map(n => `<option value="${n.id}">${n.question.substring(0, 40)}...</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label>关联类型</label>
                    <select id="relationTypeSelect">
                        <option value="prerequisite">前置知识（需要先掌握）</option>
                        <option value="extends">延伸题目（建立在当前基础上）</option>
                        <option value="related">相关题目（知识点相关）</option>
                    </select>
                </div>
                <button class="btn btn-primary" onclick="app.addRelationFromModal(${noteId})">添加关联</button>
            </div>
            <div class="existing-relations">
                <h4>当前关联</h4>
                ${this.renderRelationsPanel(noteId)}
            </div>
        `;
        modal.style.display = 'block';
    }

    addRelationFromModal(noteId1) {
        const noteId2 = parseInt(document.getElementById('relationNoteSelect').value);
        const type = document.getElementById('relationTypeSelect').value;
        this.addRelation(noteId1, noteId2, type);
        this.showRelationManager(noteId1);
        this.showToast('关联已添加', 'success');
    }

    loadTags() {
        const saved = localStorage.getItem('errorNotesTags');
        return saved ? JSON.parse(saved) : [];
    }

    saveTags() {
        localStorage.setItem('errorNotesTags', JSON.stringify(this.tags));
    }

    createTag(name, color = '#667eea') {
        const tag = {
            id: Date.now(),
            name,
            color,
            noteIds: []
        };
        this.tags.push(tag);
        this.saveTags();
        this.renderTags();
        this.showToast(`标签「${name}」已创建`, 'success');
        return tag;
    }

    deleteTag(id) {
        this.tags = this.tags.filter(t => t.id !== id);
        this.notes.forEach(note => {
            if (note.tagIds) {
                note.tagIds = note.tagIds.filter(tid => tid !== id);
            }
        });
        this.saveTags();
        this.saveNotes();
        this.renderTags();
        this.showToast('标签已删除', 'success');
    }

    addTagToNote(tagId, noteId) {
        const tag = this.tags.find(t => t.id === tagId);
        const note = this.notes.find(n => n.id === noteId);
        if (tag && note) {
            if (!note.tagIds) note.tagIds = [];
            if (!tag.noteIds) tag.noteIds = [];
            if (!note.tagIds.includes(tagId)) {
                note.tagIds.push(tagId);
                tag.noteIds.push(noteId);
                this.saveTags();
                this.saveNotes();
            }
        }
    }

    removeTagFromNote(tagId, noteId) {
        const tag = this.tags.find(t => t.id === tagId);
        const note = this.notes.find(n => n.id === noteId);
        if (tag && note && note.tagIds) {
            note.tagIds = note.tagIds.filter(id => id !== tagId);
            if (tag.noteIds) {
                tag.noteIds = tag.noteIds.filter(id => id !== noteId);
            }
            this.saveTags();
            this.saveNotes();
        }
    }

    getTagsForNote(noteId) {
        const note = this.notes.find(n => n.id === noteId);
        if (!note || !note.tagIds) return [];
        return this.tags.filter(t => note.tagIds.includes(t.id));
    }

    renderTags() {
        const container = document.getElementById('tagsList');
        if (!container) return;

        if (this.tags.length === 0) {
            container.innerHTML = '<div class="no-data">暂无标签</div>';
            return;
        }

        container.innerHTML = this.tags.map(tag => {
            const noteCount = tag.noteIds ? tag.noteIds.length : 0;
            return `
                <div class="tag-item" style="border-left-color: ${tag.color};">
                    <div class="tag-info">
                        <span class="tag-name" style="color: ${tag.color};">#${tag.name}</span>
                        <span class="tag-count">${noteCount}题</span>
                    </div>
                    <div class="tag-actions">
                        <button class="btn btn-secondary btn-sm" onclick="app.reviewByTag(${tag.id})">复习</button>
                        <button class="btn btn-danger btn-sm" onclick="app.deleteTag(${tag.id})">删除</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    reviewByTag(tagId) {
        const tag = this.tags.find(t => t.id === tagId);
        if (!tag || !tag.noteIds || tag.noteIds.length === 0) {
            this.showToast('该标签下没有题目', 'error');
            return;
        }
        const notes = tag.noteIds.map(id => this.notes.find(n => n.id === id)).filter(Boolean);
        this.reviewQueue = [...notes].sort(() => Math.random() - 0.5);
        this.currentReviewIndex = 0;
        this.reviewedCount = 0;
        this.correctCount = 0;
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        document.querySelector('[data-tab="review"]').classList.add('active');
        document.getElementById('review').classList.add('active');
        this.renderReviewQuestion();
        this.showToast(`开始复习标签「${tag.name}」`, 'success');
    }

    showTagManager(noteId) {
        const note = this.notes.find(n => n.id === noteId);
        if (!note) return;

        const modal = document.getElementById('tagModal');
        const currentTagIds = note.tagIds || [];

        let html = `
            <h3>管理标签</h3>
            <div class="current-note-info">
                <strong>当前题目：</strong>${note.question.substring(0, 50)}...
            </div>
            <div class="tag-create-section">
                <input type="text" id="newTagName" placeholder="新标签名称">
                <input type="color" id="newTagColor" value="#667eea">
                <button class="btn btn-primary btn-sm" onclick="app.createTagFromModal(${noteId})">创建并添加</button>
            </div>
            <div class="existing-tags">
                <h4>现有标签（点击添加/移除）</h4>
                <div class="tag-grid">
        `;

        this.tags.forEach(tag => {
            const isAdded = currentTagIds.includes(tag.id);
            html += `
                <div class="tag-chip ${isAdded ? 'active' : ''}" onclick="app.toggleTagFromModal(${tag.id}, ${noteId})" style="border-color: ${tag.color};">
                    <span style="color: ${tag.color};">#${tag.name}</span>
                    ${isAdded ? '<span class="tag-added">✓</span>' : ''}
                </div>
            `;
        });

        html += '</div></div>';
        document.getElementById('tagModalBody').innerHTML = html;
        modal.style.display = 'block';
    }

    createTagFromModal(noteId) {
        const name = document.getElementById('newTagName').value.trim();
        const color = document.getElementById('newTagColor').value;
        if (!name) {
            this.showToast('请输入标签名称', 'error');
            return;
        }
        const tag = this.createTag(name, color);
        this.addTagToNote(tag.id, noteId);
        this.showTagManager(noteId);
        this.showToast('标签已创建并添加到题目', 'success');
    }

    toggleTagFromModal(tagId, noteId) {
        const note = this.notes.find(n => n.id === noteId);
        if (!note.tagIds) note.tagIds = [];
        if (note.tagIds.includes(tagId)) {
            this.removeTagFromNote(tagId, noteId);
        } else {
            this.addTagToNote(tagId, noteId);
        }
        this.showTagManager(noteId);
    }

    loadAchievements() {
        const saved = localStorage.getItem('errorNotesAchievements');
        return saved ? JSON.parse(saved) : [];
    }

    saveAchievements() {
        localStorage.setItem('errorNotesAchievements', JSON.stringify(this.achievements));
    }

    checkAchievements() {
        const newAchievements = [];

        if (this.notes.length >= 10 && !this.hasAchievement('notes_10')) {
            newAchievements.push({ id: 'notes_10', name: '初学者', desc: '积累10道错题', icon: '📚' });
        }
        if (this.notes.length >= 50 && !this.hasAchievement('notes_50')) {
            newAchievements.push({ id: 'notes_50', name: '错题大户', desc: '积累50道错题', icon: '📚' });
        }
        if (this.notes.length >= 100 && !this.hasAchievement('notes_100')) {
            newAchievements.push({ id: 'notes_100', name: '题库达人', desc: '积累100道错题', icon: '🏆' });
        }

        const totalReviewed = this.reviewHistory.reduce((sum, h) => sum + h.total, 0);
        if (totalReviewed >= 50 && !this.hasAchievement('reviewed_50')) {
            newAchievements.push({ id: 'reviewed_50', name: '勤奋学者', desc: '复习50次', icon: '📖' });
        }
        if (totalReviewed >= 200 && !this.hasAchievement('reviewed_200')) {
            newAchievements.push({ id: 'reviewed_200', name: '学习狂人', desc: '复习200次', icon: '🔥' });
        }

        const totalCorrect = this.reviewHistory.reduce((sum, h) => sum + h.correct, 0);
        if (totalCorrect >= 10 && !this.hasAchievement('correct_10')) {
            newAchievements.push({ id: 'correct_10', name: '初露锋芒', desc: '答对10题', icon: '✨' });
        }
        if (totalCorrect >= 50 && !this.hasAchievement('correct_50')) {
            newAchievements.push({ id: 'correct_50', name: '正确率王者', desc: '答对50题', icon: '👑' });
        }

        if (this.streak.current >= 7 && !this.hasAchievement('streak_7')) {
            newAchievements.push({ id: 'streak_7', name: '一周坚持', desc: '连续学习7天', icon: '🌟' });
        }
        if (this.streak.current >= 30 && !this.hasAchievement('streak_30')) {
            newAchievements.push({ id: 'streak_30', name: '月度学习者', desc: '连续学习30天', icon: '🎯' });
        }

        if (this.collections.length >= 3 && !this.hasAchievement('collections_3')) {
            newAchievements.push({ id: 'collections_3', name: '整理达人', desc: '创建3个收藏夹', icon: '📁' });
        }

        if (this.learningPaths.length >= 2 && !this.hasAchievement('paths_2')) {
            newAchievements.push({ id: 'paths_2', name: '规划师', desc: '创建2条学习路线', icon: '🛤️' });
        }

        newAchievements.forEach(a => {
            this.achievements.push({ ...a, unlockedAt: new Date().toISOString() });
        });

        if (newAchievements.length > 0) {
            this.saveAchievements();
            this.renderAchievements();
            newAchievements.forEach(a => {
                this.showToast(`🎉 获得成就：${a.icon} ${a.name}`, 'success');
            });
        }
    }

    hasAchievement(id) {
        return this.achievements.find(a => a.id === id);
    }

    renderAchievements() {
        const container = document.getElementById('achievementsList');
        if (!container) return;

        const allAchievements = [
            { id: 'notes_10', name: '初学者', desc: '积累10道错题', icon: '📚' },
            { id: 'notes_50', name: '错题大户', desc: '积累50道错题', icon: '📚' },
            { id: 'notes_100', name: '题库达人', desc: '积累100道错题', icon: '🏆' },
            { id: 'reviewed_50', name: '勤奋学者', desc: '复习50次', icon: '📖' },
            { id: 'reviewed_200', name: '学习狂人', desc: '复习200次', icon: '🔥' },
            { id: 'correct_10', name: '初露锋芒', desc: '答对10题', icon: '✨' },
            { id: 'correct_50', name: '正确率王者', desc: '答对50题', icon: '👑' },
            { id: 'streak_7', name: '一周坚持', desc: '连续学习7天', icon: '🌟' },
            { id: 'streak_30', name: '月度学习者', desc: '连续学习30天', icon: '🎯' },
            { id: 'collections_3', name: '整理达人', desc: '创建3个收藏夹', icon: '📁' },
            { id: 'paths_2', name: '规划师', desc: '创建2条学习路线', icon: '🛤️' }
        ];

        container.innerHTML = allAchievements.map(a => {
            const unlocked = this.hasAchievement(a.id);
            return `
                <div class="achievement-item ${unlocked ? 'unlocked' : 'locked'}">
                    <div class="achievement-icon">${unlocked ? a.icon : '🔒'}</div>
                    <div class="achievement-info">
                        <div class="achievement-name">${a.name}</div>
                        <div class="achievement-desc">${a.desc}</div>
                    </div>
                </div>
            `;
        }).join('');
    }

    showAchievementsModal() {
        this.renderAchievements();
        document.getElementById('achievementsModal').style.display = 'block';
    }

    loadStreak() {
        const saved = localStorage.getItem('errorNotesStreak');
        if (saved) {
            const data = JSON.parse(saved);
            const today = new Date().toDateString();
            const yesterday = new Date(Date.now() - 86400000).toDateString();
            if (data.lastDate !== today && data.lastDate !== yesterday) {
                data.current = 0;
            }
            return data;
        }
        return { current: 0, longest: 0, lastDate: null };
    }

    saveStreak() {
        localStorage.setItem('errorNotesStreak', JSON.stringify(this.streak));
    }

    updateStreak() {
        const today = new Date().toDateString();
        const yesterday = new Date(Date.now() - 86400000).toDateString();

        if (this.streak.lastDate === today) {
            return;
        }

        if (this.streak.lastDate === yesterday) {
            this.streak.current++;
        } else {
            this.streak.current = 1;
        }

        if (this.streak.current > this.streak.longest) {
            this.streak.longest = this.streak.current;
        }

        this.streak.lastDate = today;
        this.saveStreak();
        this.updateStreakUI();
    }

    updateStreakUI() {
        const el = document.getElementById('streakDisplay');
        if (!el) return;
        el.innerHTML = `
            <div class="streak-info">
                <span class="streak-icon">🔥</span>
                <span class="streak-count">${this.streak.current}</span>
                <span class="streak-label">天连续学习</span>
            </div>
        `;
    }

    toggleFavorite(id) {
        const note = this.notes.find(n => n.id === id);
        if (note) {
            note.isFavorite = !note.isFavorite;
            this.saveNotes();
            this.renderManageList();
            this.showToast(note.isFavorite ? '已添加到收藏' : '已取消收藏', 'success');
        }
    }

    getFavoriteNotes() {
        return this.notes.filter(n => n.isFavorite);
    }

    getStatistics() {
        const total = this.notes.length;
        const byCategory = {};
        const byDifficulty = { easy: 0, medium: 0, hard: 0 };
        const favorites = this.notes.filter(n => n.isFavorite).length;

        this.notes.forEach(note => {
            byCategory[note.category] = (byCategory[note.category] || 0) + 1;
            byDifficulty[note.difficulty]++;
        });

        let totalHistory = { total: 0, correct: 0 };
        this.reviewHistory.forEach(h => {
            totalHistory.total += h.total;
            totalHistory.correct += h.correct;
        });

        const overallAccuracy = totalHistory.total > 0 ? Math.round((totalHistory.correct / totalHistory.total) * 100) : 0;

        return { total, byCategory, byDifficulty, favorites, overallAccuracy, totalReviewed: totalHistory.total };
    }

    renderStatistics() {
        const stats = this.getStatistics();
        const container = document.getElementById('statisticsContent');
        if (!container) return;

        const categoryBars = Object.entries(stats.byCategory).map(([cat, count]) => {
            const percent = Math.round((count / stats.total) * 100);
            return `
                <div class="stat-item">
                    <div class="stat-label">
                        <span>${cat}</span>
                        <span>${count}题 (${percent}%)</span>
                    </div>
                    <div class="stat-bar">
                        <div class="stat-fill" style="width: ${percent}%;"></div>
                    </div>
                </div>
            `;
        }).join('');

        const difficultyBars = Object.entries(stats.byDifficulty).map(([diff, count]) => {
            const percent = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
            const colors = { easy: '#52c41a', medium: '#faad14', hard: '#ff4d4f' };
            const labels = { easy: '简单', medium: '中等', hard: '困难' };
            return `
                <div class="stat-item">
                    <div class="stat-label">
                        <span>${labels[diff]}</span>
                        <span>${count}题</span>
                    </div>
                    <div class="stat-bar">
                        <div class="stat-fill" style="width: ${percent}%; background: ${colors[diff]};"></div>
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = `
            <div class="stats-overview">
                <div class="stat-card">
                    <div class="stat-number">${stats.total}</div>
                    <div class="stat-label">错题总数</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${stats.favorites}</div>
                    <div class="stat-label">收藏题目</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${stats.totalReviewed}</div>
                    <div class="stat-label">复习总题次</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number" style="color: ${stats.overallAccuracy >= 60 ? '#52c41a' : '#ff4d4f'};">${stats.overallAccuracy}%</div>
                    <div class="stat-label">历史正确率</div>
                </div>
            </div>
            <div class="stats-section">
                <h4>按分类统计</h4>
                ${categoryBars || '<div class="no-data">暂无数据</div>'}
            </div>
            <div class="stats-section">
                <h4>按难度统计</h4>
                ${difficultyBars || '<div class="no-data">暂无数据</div>'}
            </div>
            <div class="stats-section">
                <h4>📊 薄弱点分析</h4>
                ${this.renderWeakPointsAnalysis()}
            </div>
        `;
    }

    renderWeakPointsAnalysis() {
        if (this.notes.length === 0) {
            return '<div class="no-data">暂无数据</div>';
        }

        const wrongNotes = this.notes.filter(n => {
            const srData = this.spacedRepetitionData[n.id];
            return !srData || srData.correctCount === 0 || (srData.correctCount / srData.totalReviews) < 0.5;
        });

        const hardNotes = this.notes.filter(n => n.difficulty === 'hard');

        const lowGradeNotes = this.notes.filter(n => {
            const srData = this.spacedRepetitionData[n.id];
            return srData && srData.grade && srData.grade < 3;
        });

        const neverReviewed = this.notes.filter(n => {
            const srData = this.spacedRepetitionData[n.id];
            return !srData || srData.totalReviews === 0;
        });

        const analysisHtml = [];

        if (wrongNotes.length > 0) {
            analysisHtml.push(`
                <div class="weak-point-item">
                    <div class="weak-point-header">
                        <span class="weak-point-icon">❌</span>
                        <span class="weak-point-title">掌握较差的题目 (${wrongNotes.length})</span>
                    </div>
                    <div class="weak-point-list">
                        ${wrongNotes.slice(0, 5).map(n => `
                            <div class="weak-point-note" onclick="app.showDetail(${n.id})">
                                ${n.question.substring(0, 40)}...
                            </div>
                        `).join('')}
                        ${wrongNotes.length > 5 ? `<div class="weak-point-more">还有 ${wrongNotes.length - 5} 道...</div>` : ''}
                    </div>
                </div>
            `);
        }

        if (hardNotes.length > 0) {
            analysisHtml.push(`
                <div class="weak-point-item">
                    <div class="weak-point-header">
                        <span class="weak-point-icon">🔥</span>
                        <span class="weak-point-title">困难题目 (${hardNotes.length})</span>
                    </div>
                    <div class="weak-point-list">
                        ${hardNotes.slice(0, 5).map(n => `
                            <div class="weak-point-note" onclick="app.showDetail(${n.id})">
                                ${n.question.substring(0, 40)}...
                            </div>
                        `).join('')}
                    </div>
                </div>
            `);
        }

        if (lowGradeNotes.length > 0) {
            analysisHtml.push(`
                <div class="weak-point-item">
                    <div class="weak-point-header">
                        <span class="weak-point-icon">📉</span>
                        <span class="weak-point-title">艾宾浩斯等级较低 (${lowGradeNotes.length})</span>
                    </div>
                    <div class="weak-point-list">
                        ${lowGradeNotes.slice(0, 5).map(n => {
                            const srData = this.spacedRepetitionData[n.id];
                            return `
                                <div class="weak-point-note" onclick="app.showDetail(${n.id})">
                                    等级${srData.grade || 1} - ${n.question.substring(0, 30)}...
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            `);
        }

        if (neverReviewed.length > 0) {
            analysisHtml.push(`
                <div class="weak-point-item">
                    <div class="weak-point-header">
                        <span class="weak-point-icon">⏰</span>
                        <span class="weak-point-title">从未复习 (${neverReviewed.length})</span>
                    </div>
                    <div class="weak-point-list">
                        ${neverReviewed.slice(0, 5).map(n => `
                            <div class="weak-point-note" onclick="app.showDetail(${n.id})">
                                ${n.question.substring(0, 40)}...
                            </div>
                        `).join('')}
                    </div>
                </div>
            `);
        }

        if (analysisHtml.length === 0) {
            return '<div class="no-data">🎉 太棒了！暂时没有发现薄弱点！</div>';
        }

        return analysisHtml.join('');
    }

    showRandomQuestion() {
        if (this.notes.length === 0) {
            this.showToast('暂无错题', 'error');
            return;
        }
        const randomNote = this.notes[Math.floor(Math.random() * this.notes.length)];
        this.showDetail(randomNote.id);
    }

    highlightKeyword(text, keyword) {
        if (!keyword) return text;
        const regex = new RegExp(`(${keyword})`, 'gi');
        return text.replace(regex, '<mark class="highlight">$1</mark>');
    }

    renderSearchResults() {
        const keyword = document.getElementById('searchInput').value.toLowerCase();
        const category = document.getElementById('categoryFilter').value;

        let filtered = this.notes;

        if (category) {
            filtered = filtered.filter(n => n.category === category);
        }

        if (keyword) {
            filtered = filtered.filter(n =>
                n.question.toLowerCase().includes(keyword) ||
                n.wrongAnswer.toLowerCase().includes(keyword) ||
                n.correctAnswer.toLowerCase().includes(keyword) ||
                n.reason.toLowerCase().includes(keyword)
            );
        }

        const container = document.getElementById('searchResults');

        if (filtered.length === 0) {
            container.innerHTML = '<div class="no-data">没有找到匹配的错题</div>';
            return;
        }

        container.innerHTML = filtered.map(note => `
            <div class="question-card ${note.isFavorite ? 'favorite' : ''}">
                <div class="meta">
                    <span class="tag">${note.category}</span>
                    <span class="difficulty ${note.difficulty}">${this.getDifficultyLabel(note.difficulty)}</span>
                    ${note.isFavorite ? '<span class="favorite-tag">⭐</span>' : ''}
                </div>
                <h3>${this.highlightKeyword(note.question.substring(0, 100), keyword)}${note.question.length > 100 ? '...' : ''}</h3>
                <button class="btn btn-secondary" onclick="app.showDetail(${note.id})">查看详情</button>
            </div>
        `).join('');
    }

    renderManageList() {
        const container = document.getElementById('manageList');

        if (this.notes.length === 0) {
            container.innerHTML = '<div class="no-data">暂无错题，去添加吧！</div>';
            return;
        }

        container.innerHTML = this.notes.map(note => `
            <div class="manage-item ${note.isFavorite ? 'favorite-item' : ''}">
                <div class="content">
                    <h4>${note.question.substring(0, 50)}${note.question.length > 50 ? '...' : ''}</h4>
                    <p>${note.category} - ${this.getDifficultyLabel(note.difficulty)} ${note.isFavorite ? '⭐' : ''}</p>
                </div>
                <div class="actions">
                    <button class="btn btn-icon" onclick="app.toggleFavorite(${note.id})" title="收藏">${note.isFavorite ? '⭐' : '☆'}</button>
                    <button class="btn btn-secondary" onclick="app.editNote(${note.id})">编辑</button>
                    <button class="btn btn-danger" onclick="app.deleteNote(${note.id})">删除</button>
                </div>
            </div>
        `).join('');
    }

    showHelp() {
        const modal = document.getElementById('helpModal');
        document.getElementById('helpContent').innerHTML = `
            <h3>⌨️ 键盘快捷键</h3>
            <div class="shortcut-list">
                <div class="shortcut-item">
                    <kbd>Ctrl</kbd> + <kbd>Enter</kbd>
                    <span>提交答案</span>
                </div>
                <div class="shortcut-item">
                    <kbd>Ctrl</kbd> + <kbd>D</kbd>
                    <span>切换深色模式</span>
                </div>
                <div class="shortcut-item">
                    <kbd>Escape</kbd>
                    <span>关闭弹窗</span>
                </div>
                <div class="shortcut-item">
                    <kbd>Ctrl</kbd> + <kbd>R</kbd>
                    <span>随机查看一道错题</span>
                </div>
            </div>
            <h3 style="margin-top: 20px;">💡 使用提示</h3>
            <ul class="help-tips">
                <li>收藏的错题会显示⭐标记，便于重点复习</li>
                <li>支持导入/导出JSON格式数据备份</li>
                <li>艾宾浩斯复习会根据记忆曲线安排复习时间</li>
                <li>每日目标完成后会有成就感哦！</li>
            </ul>
        `;
        modal.style.display = 'block';
    }

    printNotes() {
        const printWindow = window.open('', '_blank');
        const stats = this.getStatistics();
        const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>错题本打印</title>
                <style>
                    body { font-family: Arial, sans-serif; padding: 20px; }
                    h1 { text-align: center; border-bottom: 2px solid #333; padding-bottom: 10px; }
                    .stats { text-align: center; margin: 20px 0; }
                    .question { border: 1px solid #ddd; padding: 15px; margin: 15px 0; border-radius: 8px; }
                    .question h3 { margin-bottom: 10px; }
                    .answer { color: #52c41a; margin-top: 10px; }
                    .wrong { color: #ff4d4f; margin-top: 5px; }
                    .reason { color: #666; font-style: italic; margin-top: 10px; }
                    .meta { font-size: 12px; color: #999; margin-bottom: 10px; }
                </style>
            </head>
            <body>
                <h1>📝 编程错题本</h1>
                <div class="stats">
                    <p>总计: ${stats.total} 题 | 已复习: ${stats.totalReviewed} 次 | 历史正确率: ${stats.overallAccuracy}%</p>
                    <p>导出日期: ${new Date().toLocaleDateString('zh-CN')}</p>
                </div>
                ${this.notes.map(note => `
                    <div class="question">
                        <div class="meta">${note.category} - ${this.getDifficultyLabel(note.difficulty)}</div>
                        <h3>${note.question}</h3>
                        <div class="wrong">✗ 错误答案: ${note.wrongAnswer}</div>
                        <div class="answer">✓ 正确答案: ${note.correctAnswer}</div>
                        <div class="reason">📝 原因: ${note.reason}</div>
                    </div>
                `).join('')}
            </body>
            </html>
        `;
        printWindow.document.write(html);
        printWindow.document.close();
        printWindow.print();
    }

    checkAnswer() {
        const userAnswer = document.getElementById('userAnswer').value.trim();
        const note = this.reviewQueue[this.currentReviewIndex];

        let isCorrect = false;
        if (userAnswer.toLowerCase() === note.correctAnswer.toLowerCase()) {
            isCorrect = true;
            this.correctCount++;
            this.playSound('correct');
        } else {
            this.playSound('wrong');
        }
        this.reviewedCount++;
        this.updateDailyGoalProgress(isCorrect);
        this.updateSpacedRepetition(note.id, isCorrect);
        this.updateStreak();
        this.checkAchievements();
    }
}

const app = new ErrorNoteApp();