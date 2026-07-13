// App State
const state = {
    mode: 'pomodoro', // 'pomodoro', 'shortBreak', 'longBreak'
    timeRemaining: 25 * 60,
    isRunning: false,
    interval: null,
    tasks: JSON.parse(localStorage.getItem('pomodoro_tasks')) || []
};

// Configuration
const MODES = {
    pomodoro: 25 * 60,
    shortBreak: 5 * 60,
    longBreak: 15 * 60
};

// DOM Elements
const body = document.body;
const minutesDisplay = document.getElementById('minutes');
const secondsDisplay = document.getElementById('seconds');
const modeBtns = document.querySelectorAll('.mode-btn');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');
const alarmSound = document.getElementById('alarmSound');

const taskForm = document.getElementById('taskForm');
const taskInput = document.getElementById('taskInput');
const taskList = document.getElementById('taskList');
const clearTasksBtn = document.getElementById('clearTasksBtn');

// Initialize App
function init() {
    updateTimerDisplay();
    renderTasks();
    setTheme(state.mode);
}

// Timer Logic
function updateTimerDisplay() {
    const mins = Math.floor(state.timeRemaining / 60);
    const secs = state.timeRemaining % 60;
    
    minutesDisplay.textContent = mins.toString().padStart(2, '0');
    secondsDisplay.textContent = secs.toString().padStart(2, '0');
    
    // Update document title
    const modeName = state.mode.charAt(0).toUpperCase() + state.mode.slice(1).replace('Break', ' Break');
    document.title = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')} - ${modeName} | Focus`;
}

function startTimer() {
    if (state.isRunning) return;
    
    state.isRunning = true;
    startBtn.style.display = 'none';
    pauseBtn.style.display = 'flex';
    
    state.interval = setInterval(() => {
        state.timeRemaining--;
        updateTimerDisplay();
        
        if (state.timeRemaining <= 0) {
            completeTimer();
        }
    }, 1000);
}

function pauseTimer() {
    if (!state.isRunning) return;
    
    state.isRunning = false;
    startBtn.style.display = 'flex';
    pauseBtn.style.display = 'none';
    
    clearInterval(state.interval);
}

function resetTimer() {
    pauseTimer();
    state.timeRemaining = MODES[state.mode];
    updateTimerDisplay();
}

function completeTimer() {
    pauseTimer();
    alarmSound.play().catch(e => console.log('Audio play prevented by browser', e));
    
    // Auto switch modes logic
    if (state.mode === 'pomodoro') {
        switchMode('shortBreak');
    } else {
        switchMode('pomodoro');
    }
}

function switchMode(newMode) {
    if (state.mode === newMode) return;
    
    // Ask for confirmation if timer is running
    if (state.isRunning) {
        const confirmSwitch = confirm('Timer is running. Are you sure you want to switch modes?');
        if (!confirmSwitch) return;
    }
    
    state.mode = newMode;
    
    // Update active button
    modeBtns.forEach(btn => {
        if (btn.dataset.mode === newMode) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    
    setTheme(newMode);
    resetTimer();
}

function setTheme(mode) {
    body.className = `mode-${mode}`;
}

// Event Listeners - Timer
startBtn.addEventListener('click', startTimer);
pauseBtn.addEventListener('click', pauseTimer);
resetBtn.addEventListener('click', resetTimer);

modeBtns.forEach(btn => {
    btn.addEventListener('click', () => switchMode(btn.dataset.mode));
});

// Tasks Logic
function saveTasks() {
    localStorage.setItem('pomodoro_tasks', JSON.stringify(state.tasks));
}

function renderTasks() {
    taskList.innerHTML = '';
    
    if (state.tasks.length === 0) {
        taskList.innerHTML = '<li style="text-align: center; color: var(--text-secondary); font-size: 0.9rem; padding: 1rem 0;">No tasks yet. Add one above!</li>';
        return;
    }
    
    state.tasks.forEach((task) => {
        const li = document.createElement('li');
        li.className = `task-item ${task.completed ? 'completed' : ''}`;
        
        li.innerHTML = `
            <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} data-id="${task.id}">
            <span class="task-text">${escapeHTML(task.text)}</span>
            <button class="delete-task-btn" data-id="${task.id}">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
        `;
        
        taskList.appendChild(li);
    });
}

function addTask(text) {
    const newTask = {
        id: Date.now().toString(),
        text: text,
        completed: false
    };
    
    state.tasks.push(newTask);
    saveTasks();
    renderTasks();
}

function toggleTask(id) {
    const task = state.tasks.find(t => t.id === id);
    if (task) {
        task.completed = !task.completed;
        saveTasks();
        renderTasks();
    }
}

function deleteTask(id) {
    state.tasks = state.tasks.filter(t => t.id !== id);
    saveTasks();
    renderTasks();
}

function clearAllTasks() {
    if (state.tasks.length === 0) return;
    
    const confirmClear = confirm('Are you sure you want to clear all tasks?');
    if (confirmClear) {
        state.tasks = [];
        saveTasks();
        renderTasks();
    }
}

// Helper to prevent XSS
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

// Event Listeners - Tasks
taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = taskInput.value.trim();
    
    if (text) {
        addTask(text);
        taskInput.value = '';
    }
});

taskList.addEventListener('click', (e) => {
    // Handle checkbox click
    if (e.target.classList.contains('task-checkbox')) {
        toggleTask(e.target.dataset.id);
    }
    
    // Handle delete button click
    const deleteBtn = e.target.closest('.delete-task-btn');
    if (deleteBtn) {
        deleteTask(deleteBtn.dataset.id);
    }
});

clearTasksBtn.addEventListener('click', clearAllTasks);

// Start
init();
