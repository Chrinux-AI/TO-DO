// Main Application
class MindTrackApp {
    constructor() {
        this.apiBaseUrl = '/api';
        this.currentTheme = localStorage.getItem('theme') || 'light';
        this.init();
    }

    async init() {
        // Initialize the application
        this.cacheDomElements();
        this.setupEventListeners();
        this.setTheme(this.currentTheme);
        await this.loadInitialData();
        this.updateDateDisplay();
        this.setupServiceWorker();
    }

    cacheDomElements() {
        // Cache DOM elements for better performance
        this.dom = {
            // Main containers
            app: document.getElementById('app'),
            
            // Task related
            taskList: document.getElementById('task-list'),
            newTaskInput: document.getElementById('new-task-input'),
            addTaskBtn: document.getElementById('add-task-btn'),
            
            // Reflection related
            reflectionText: document.getElementById('reflection-text'),
            reflectionPrompt: document.getElementById('reflection-prompt'),
            saveStatus: document.getElementById('save-status'),
            
            // Navigation
            navLinks: document.querySelectorAll('.main-nav li'),
            views: document.querySelectorAll('.view'),
            
            // Theme toggle
            themeToggle: document.getElementById('theme-toggle'),
            
            // Date and progress
            currentDateEl: document.getElementById('current-date'),
            dayProgressEl: document.getElementById('day-progress')
        };
        
        // State
        this.state = {
            tasks: [],
            reflections: [],
            currentReflection: {
                content: '',
                prompt: 'What\'s one thing you learned today?'
            },
            saveTimeout: null,
            isSaving: false
        };
    }

    setupEventListeners() {
        // Task events
        this.dom.addTaskBtn.addEventListener('click', () => this.addTask());
        this.dom.newTaskInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTask();
        });
        
        // Reflection events
        this.dom.reflectionText.addEventListener('input', () => this.handleReflectionInput());
        
        // Navigation events
        this.dom.navLinks.forEach(link => {
            link.addEventListener('click', (e) => this.switchView(e));
        });
        
        // Theme toggle
        this.dom.themeToggle.addEventListener('click', () => this.toggleTheme());
        
        // Window events
        window.addEventListener('beforeunload', () => this.saveReflection());
    }

    async loadInitialData() {
        try {
            // Load tasks
            const tasksResponse = await fetch(`${this.apiBaseUrl}/tasks`);
            this.state.tasks = await tasksResponse.json();
            this.renderTasks();
            
            // Load reflections
            const reflectionsResponse = await fetch(`${this.apiBaseUrl}/reflections`);
            this.state.reflections = await reflectionsResponse.json();
            this.renderReflections();
            
            // Load today's reflection if exists
            const todayReflection = this.state.reflections.find(r => {
                const reflectionDate = new Date(r.created_at).toDateString();
                const today = new Date().toDateString();
                return reflectionDate === today;
            });
            
            if (todayReflection) {
                this.dom.reflectionText.value = todayReflection.content;
                this.state.currentReflection.content = todayReflection.content;
                this.state.currentReflection.prompt = todayReflection.prompt;
                this.dom.reflectionPrompt.textContent = todayReflection.prompt;
            } else {
                // Set a default prompt if none exists
                const prompts = [
                    "What's one thing you're grateful for today?",
                    "What was the highlight of your day?",
                    "What's one thing you learned today?",
                    "How did you take care of yourself today?",
                    "What's one thing you'd like to do better tomorrow?"
                ];
                const randomPrompt = prompts[Math.floor(Math.random() * prompts.length)];
                this.state.currentReflection.prompt = randomPrompt;
                this.dom.reflectionPrompt.textContent = randomPrompt;
            }
        } catch (error) {
            console.error('Error loading initial data:', error);
            this.showNotification('Error loading data. Please refresh the page.', 'error');
        }
    }

    // Task Management
    async addTask() {
        const title = this.dom.newTaskInput.value.trim();
        if (!title) return;
        
        try {
            const newTask = {
                title,
                description: '',
                due_date: new Date().toISOString().split('T')[0],
                completed: false
            };
            
            const response = await fetch(`${this.apiBaseUrl}/tasks`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newTask)
            });
            
            if (response.ok) {
                const task = await response.json();
                this.state.tasks.push(task);
                this.renderTasks();
                this.dom.newTaskInput.value = '';
                this.updateProgress();
                this.showNotification('Task added successfully!');
            }
        } catch (error) {
            console.error('Error adding task:', error);
            this.showNotification('Failed to add task. Please try again.', 'error');
        }
    }

    async toggleTaskStatus(taskId) {
        try {
            const task = this.state.tasks.find(t => t.id === taskId);
            if (!task) return;
            
            const updatedTask = { ...task, completed: !task.completed };
            
            const response = await fetch(`${this.apiBaseUrl}/tasks/${taskId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatedTask)
            });
            
            if (response.ok) {
                const updatedTask = await response.json();
                const taskIndex = this.state.tasks.findIndex(t => t.id === taskId);
                if (taskIndex !== -1) {
                    this.state.tasks[taskIndex] = updatedTask;
                    this.renderTasks();
                    this.updateProgress();
                }
            }
        } catch (error) {
            console.error('Error toggling task status:', error);
            this.showNotification('Failed to update task. Please try again.', 'error');
        }
    }

    async deleteTask(taskId) {
        if (!confirm('Are you sure you want to delete this task?')) return;
        
        try {
            const response = await fetch(`${this.apiBaseUrl}/tasks/${taskId}`, {
                method: 'DELETE'
            });
            
            if (response.ok) {
                this.state.tasks = this.state.tasks.filter(t => t.id !== taskId);
                this.renderTasks();
                this.updateProgress();
                this.showNotification('Task deleted successfully!');
            }
        } catch (error) {
            console.error('Error deleting task:', error);
            this.showNotification('Failed to delete task. Please try again.', 'error');
        }
    }

    // Reflection Management
    handleReflectionInput() {
        this.state.currentReflection.content = this.dom.reflectionText.value;
        this.scheduleSaveReflection();
    }

    scheduleSaveReflection() {
        // Clear any existing timeout
        if (this.state.saveTimeout) {
            clearTimeout(this.state.saveTimeout);
        }
        
        // Set a new timeout
        this.state.saveTimeout = setTimeout(() => {
            this.saveReflection();
        }, 1500);
        
        // Update UI to show saving state
        if (!this.state.isSaving) {
            this.state.isSaving = true;
            this.dom.saveStatus.textContent = 'Saving...';
            this.dom.saveStatus.classList.add('saving');
        }
    }

    async saveReflection() {
        // Clear any pending save
        if (this.state.saveTimeout) {
            clearTimeout(this.state.saveTimeout);
            this.state.saveTimeout = null;
        }
        
        // Don't save empty reflections
        if (!this.state.currentReflection.content.trim()) {
            this.state.isSaving = false;
            this.dom.saveStatus.textContent = 'All changes saved';
            this.dom.saveStatus.classList.remove('saving');
            return;
        }
        
        try {
            const response = await fetch(`${this.apiBaseUrl}/reflections`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    content: this.state.currentReflection.content,
                    prompt: this.state.currentReflection.prompt
                })
            });
            
            if (response.ok) {
                const savedReflection = await response.json();
                
                // Update or add the reflection to the list
                const existingIndex = this.state.reflections.findIndex(
                    r => new Date(r.created_at).toDateString() === new Date().toDateString()
                );
                
                if (existingIndex !== -1) {
                    this.state.reflections[existingIndex] = savedReflection;
                } else {
                    this.state.reflections.push(savedReflection);
                }
                
                // Update UI
                this.state.isSaving = false;
                this.dom.saveStatus.textContent = 'All changes saved';
                this.dom.saveStatus.classList.remove('saving');
            }
        } catch (error) {
            console.error('Error saving reflection:', error);
            this.dom.saveStatus.textContent = 'Failed to save. Retrying...';
            this.dom.saveStatus.classList.add('saving');
            
            // Retry after a delay
            setTimeout(() => this.saveReflection(), 2000);
        }
    }

    // View Management
    switchView(event) {
        const targetView = event.currentTarget.getAttribute('data-view');
        
        // Update active nav link
        this.dom.navLinks.forEach(link => {
            link.classList.remove('active');
        });
        event.currentTarget.classList.add('active');
        
        // Show the selected view
        this.dom.views.forEach(view => {
            view.classList.remove('active');
            if (view.id === `${targetView}-view`) {
                view.classList.add('active');
            }
        });
        
        // Load data for the selected view if needed
        if (targetView === 'reflections') {
            this.renderReflections();
        } else if (targetView === 'week') {
            // Load week view data
        } else if (targetView === 'month') {
            // Load month view data
        }
    }

    // Theme Management
    toggleTheme() {
        const newTheme = this.currentTheme === 'light' ? 'dark' : 'light';
        this.setTheme(newTheme);
    }

    setTheme(theme) {
        this.currentTheme = theme;
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
        
        // Update theme toggle icon
        this.dom.themeToggle.textContent = theme === 'light' ? '🌓' : '🌞';
    }

    // Rendering
    renderTasks() {
        if (!this.dom.taskList) return;
        
        // Filter tasks for today (in a real app, you'd filter by date)
        const todayTasks = [...this.state.tasks].sort((a, b) => 
            new Date(a.due_date) - new Date(b.due_date)
        );
        
        if (todayTasks.length === 0) {
            this.dom.taskList.innerHTML = '<p class="no-tasks">No tasks for today. Add one above!</p>';
            return;
        }
        
        this.dom.taskList.innerHTML = todayTasks.map(task => `
            <div class="task-item ${task.completed ? 'completed' : ''}" data-task-id="${task.id}">
                <input type="checkbox" 
                       ${task.completed ? 'checked' : ''} 
                       onchange="app.toggleTaskStatus(${task.id})">
                <span class="task-title">${this.escapeHtml(task.title)}</span>
                <div class="task-actions">
                    <button class="btn-icon" onclick="app.deleteTask(${task.id}, event)">🗑️</button>
                </div>
            </div>
        `).join('');
        
        this.updateProgress();
    }

    renderReflections() {
        const reflectionsList = document.getElementById('reflections-list');
        if (!reflectionsList) return;
        
        if (this.state.reflections.length === 0) {
            reflectionsList.innerHTML = '<p>No reflections yet. Start by adding one in the Today view!</p>';
            return;
        }
        
        // Group reflections by date
        const reflectionsByDate = this.state.reflections.reduce((acc, reflection) => {
            const date = new Date(reflection.created_at).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                weekday: 'long'
            });
            
            if (!acc[date]) {
                acc[date] = [];
            }
            
            acc[date].push(reflection);
            return acc;
        }, {});
        
        // Render grouped reflections
        reflectionsList.innerHTML = Object.entries(reflectionsByDate).map(([date, reflections]) => `
            <div class="reflection-day">
                <h3>${date}</h3>
                ${reflections.map(reflection => `
                    <div class="reflection-item">
                        <div class="reflection-prompt">${this.escapeHtml(reflection.prompt)}</div>
                        <div class="reflection-content">${this.escapeHtml(reflection.content)}</div>
                    </div>
                `).join('')}
            </div>
        `).join('');
    }

    // Utility Methods
    updateDateDisplay() {
        const now = new Date();
        const options = { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        };
        
        this.dom.currentDateEl.textContent = now.toLocaleDateString('en-US', options);
    }

    updateProgress() {
        const totalTasks = this.state.tasks.length;
        if (totalTasks === 0) {
            this.dom.dayProgressEl.textContent = 'No tasks for today';
            return;
        }
        
        const completedTasks = this.state.tasks.filter(t => t.completed).length;
        const progress = Math.round((completedTasks / totalTasks) * 100);
        
        this.dom.dayProgressEl.textContent = `${progress}% Complete`;
        this.dom.dayProgressEl.style.color = progress === 100 ? 'var(--success)' : 'var(--text-secondary)';
    }

    showNotification(message, type = 'success') {
        // In a real app, you'd show a toast notification
        console.log(`[${type.toUpperCase()}] ${message}`);
    }

    escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    // Service Worker
    setupServiceWorker() {
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('/sw.js')
                    .then(registration => {
                        console.log('ServiceWorker registration successful');
                    })
                    .catch(err => {
                        console.log('ServiceWorker registration failed: ', err);
                    });
            });
        }
    }
}

// Initialize the application when the DOM is fully loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new MindTrackApp();
});

// Make app methods globally available for HTML event handlers
window.toggleTaskStatus = (taskId) => window.app.toggleTaskStatus(taskId);
window.deleteTask = (taskId, event) => {
    event.stopPropagation();
    window.app.deleteTask(taskId);
};
