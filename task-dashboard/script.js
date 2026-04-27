document.addEventListener('DOMContentLoaded', () => {
    // --- Task Manager Logic ---
    const taskForm = document.getElementById('task-form');
    const taskInput = document.getElementById('task-input');
    const taskList = document.getElementById('task-list');
    const taskCountEl = document.getElementById('task-count');

    let tasks = JSON.parse(localStorage.getItem('focus_tasks')) || [];

    function saveTasks() {
        localStorage.setItem('focus_tasks', JSON.stringify(tasks));
        updateTaskCount();
    }

    function updateTaskCount() {
        const activeCount = tasks.filter(t => !t.completed).length;
        taskCountEl.textContent = `${activeCount} Task${activeCount !== 1 ? 's' : ''}`;
    }

    function renderTasks() {
        taskList.innerHTML = '';
        if (tasks.length === 0) {
            taskList.innerHTML = '<li class="empty-state">No tasks yet. Add one above!</li>';
            return;
        }

        tasks.forEach(task => {
            const li = document.createElement('li');
            li.className = `task-item ${task.completed ? 'completed' : ''}`;
            li.dataset.id = task.id;

            li.innerHTML = `
                <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}>
                <span class="task-text">${escapeHTML(task.text)}</span>
                <button class="delete-btn" aria-label="Delete Task">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"></path><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                </button>
            `;

            // Toggle Completion
            const checkbox = li.querySelector('.task-checkbox');
            checkbox.addEventListener('change', (e) => {
                task.completed = e.target.checked;
                li.classList.toggle('completed', task.completed);
                saveTasks();
            });

            // Delete Task
            const deleteBtn = li.querySelector('.delete-btn');
            deleteBtn.addEventListener('click', () => {
                li.classList.add('removing');
                setTimeout(() => {
                    tasks = tasks.filter(t => t.id !== task.id);
                    saveTasks();
                    renderTasks();
                }, 300); // Wait for animation
            });

            taskList.appendChild(li);
        });
        updateTaskCount();
    }

    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = taskInput.value.trim();
        if (!text) return;

        const newTask = {
            id: Date.now().toString(),
            text,
            completed: false
        };

        tasks.push(newTask);
        saveTasks();
        taskInput.value = '';
        renderTasks();
    });

    // Utility to prevent XSS
    function escapeHTML(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // Initialize Tasks
    renderTasks();


    // --- Pomodoro Timer Logic ---
    const WORK_TIME = 25 * 60;
    const BREAK_TIME = 5 * 60;
    
    let currentMode = 'work'; // 'work' or 'break'
    let timeLeft = WORK_TIME;
    let timerId = null;
    let isRunning = false;

    const timeLeftEl = document.getElementById('time-left');
    const timerStatusEl = document.getElementById('timer-status');
    const btnToggleTimer = document.getElementById('btn-toggle-timer');
    const btnResetTimer = document.getElementById('btn-reset-timer');
    const iconPlay = document.getElementById('icon-play');
    const iconPause = document.getElementById('icon-pause');
    const modeBtns = document.querySelectorAll('.mode-btn');
    
    // Progress Ring Setup
    const circle = document.getElementById('progress-circle');
    const radius = circle.r.baseVal.value;
    const circumference = radius * 2 * Math.PI;
    
    circle.style.strokeDasharray = `${circumference} ${circumference}`;
    circle.style.strokeDashoffset = circumference;

    function setProgress(percent) {
        const offset = circumference - percent / 100 * circumference;
        circle.style.strokeDashoffset = offset;
    }

    function formatTime(seconds) {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }

    function updateTimerDisplay() {
        timeLeftEl.textContent = formatTime(timeLeft);
        const total = currentMode === 'work' ? WORK_TIME : BREAK_TIME;
        const progress = ((total - timeLeft) / total) * 100;
        setProgress(progress);
        
        document.title = `${formatTime(timeLeft)} - ${currentMode === 'work' ? 'Focus' : 'Break'} | Focus Flow`;
    }

    function toggleTimer() {
        if (isRunning) {
            clearInterval(timerId);
            isRunning = false;
            iconPlay.style.display = 'block';
            iconPause.style.display = 'none';
            timerStatusEl.textContent = 'Paused';
        } else {
            isRunning = true;
            iconPlay.style.display = 'none';
            iconPause.style.display = 'block';
            timerStatusEl.textContent = currentMode === 'work' ? 'Focusing...' : 'Taking a break...';
            
            timerId = setInterval(() => {
                timeLeft--;
                updateTimerDisplay();
                
                if (timeLeft <= 0) {
                    clearInterval(timerId);
                    isRunning = false;
                    playAlarm();
                    
                    // Auto switch mode
                    if (currentMode === 'work') {
                        setMode('break');
                    } else {
                        setMode('work');
                    }
                }
            }, 1000);
        }
    }

    function resetTimer() {
        clearInterval(timerId);
        isRunning = false;
        iconPlay.style.display = 'block';
        iconPause.style.display = 'none';
        
        timeLeft = currentMode === 'work' ? WORK_TIME : BREAK_TIME;
        timerStatusEl.textContent = 'Ready';
        updateTimerDisplay();
        setProgress(0); // Reset visual immediately
    }

    function setMode(mode) {
        currentMode = mode;
        modeBtns.forEach(btn => btn.classList.toggle('active', btn.dataset.mode === mode));
        resetTimer();
        
        // Update gradient colors based on mode
        const gradient = document.getElementById('gradient');
        if (mode === 'work') {
            gradient.innerHTML = `
                <stop offset="0%" stop-color="#8b5cf6" />
                <stop offset="100%" stop-color="#3b82f6" />
            `;
            timerStatusEl.textContent = 'Ready to focus';
        } else {
            gradient.innerHTML = `
                <stop offset="0%" stop-color="#10b981" />
                <stop offset="100%" stop-color="#34d399" />
            `;
            timerStatusEl.textContent = 'Ready for a break';
        }
    }

    function playAlarm() {
        // Simple beep using Web Audio API if available
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(880, ctx.currentTime);
            osc.connect(gain);
            gain.connect(ctx.destination);
            
            osc.start();
            gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + 1);
            osc.stop(ctx.currentTime + 1);
        } catch(e) {
            console.log("Audio not supported or blocked");
        }
    }

    btnToggleTimer.addEventListener('click', toggleTimer);
    btnResetTimer.addEventListener('click', resetTimer);
    
    modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (btn.dataset.mode !== currentMode) {
                setMode(btn.dataset.mode);
            }
        });
    });

    // Initialize Timer
    updateTimerDisplay();
});
