// Common plants for quick add
const COMMON_PLANTS = [
    'Spinach', 'Kale', 'Broccoli', 'Carrot', 'Tomato', 'Cucumber',
    'Bell Pepper', 'Onion', 'Garlic', 'Lettuce', 'Avocado', 'Apple',
    'Banana', 'Blueberry', 'Strawberry', 'Orange', 'Lemon', 'Chickpea',
    'Lentil', 'Black Bean', 'Almond', 'Walnut', 'Quinoa', 'Brown Rice',
    'Oats', 'Sweet Potato', 'Potato', 'Mushroom', 'Zucchini', 'Arugula'
];

// Storage Manager
class StorageManager {
    constructor() {
        this.storageKey = 'plantTracker';
    }

    getData() {
        const data = localStorage.getItem(this.storageKey);
        return data ? JSON.parse(data) : { entries: [] };
    }

    saveData(data) {
        localStorage.setItem(this.storageKey, JSON.stringify(data));
    }

    addEntry(plantName) {
        const data = this.getData();
        const entry = {
            id: Date.now(),
            plant: plantName.toLowerCase().trim(),
            timestamp: new Date().toISOString()
        };
        data.entries.push(entry);
        this.saveData(data);
        return entry;
    }

    removeEntry(id) {
        const data = this.getData();
        data.entries = data.entries.filter(entry => entry.id !== id);
        this.saveData(data);
    }

    getEntries(startDate = null, endDate = null) {
        const data = this.getData();
        if (!startDate) return data.entries;

        return data.entries.filter(entry => {
            const entryDate = new Date(entry.timestamp);
            return entryDate >= startDate && entryDate <= endDate;
        });
    }
}

// Date Helpers
class DateHelper {
    static getWeekStart(date = new Date()) {
        const d = new Date(date);
        d.setHours(0, 0, 0, 0);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday as start
        d.setDate(diff);
        return d;
    }

    static getWeekEnd(date = new Date()) {
        const start = this.getWeekStart(date);
        const end = new Date(start);
        end.setDate(start.getDate() + 6);
        end.setHours(23, 59, 59, 999);
        return end;
    }

    static getMonthStart(date = new Date()) {
        return new Date(date.getFullYear(), date.getMonth(), 1);
    }

    static getMonthEnd(date = new Date()) {
        return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
    }

    static formatDate(date) {
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }

    static formatTime(date) {
        return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    }

    static getDayName(date) {
        return date.toLocaleDateString('en-US', { weekday: 'long' });
    }

    static isSameDay(date1, date2) {
        return date1.getDate() === date2.getDate() &&
               date1.getMonth() === date2.getMonth() &&
               date1.getFullYear() === date2.getFullYear();
    }
}

// App Controller
class PlantTrackerApp {
    constructor() {
        this.storage = new StorageManager();
        this.currentTab = 'track';
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.renderQuickAdd();
        this.switchTab('track');
    }

    setupEventListeners() {
        // Tab switching
        document.querySelectorAll('.tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const tabName = e.target.dataset.tab;
                this.switchTab(tabName);
            });
        });

        // Add plant
        document.getElementById('add-custom-btn').addEventListener('click', () => {
            this.addPlant();
        });

        document.getElementById('plant-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.addPlant();
            }
        });

        // Input for suggestions
        const input = document.getElementById('plant-input');
        input.addEventListener('input', (e) => {
            this.updateSuggestions(e.target.value);
        });

        // Suggestion chips
        document.getElementById('plant-suggestions-chips').addEventListener('click', (e) => {
            if (e.target.classList.contains('plant-chip')) {
                const plantName = e.target.textContent;
                this.addPlant(plantName);
            }
        });
    }

    switchTab(tabName) {
        this.currentTab = tabName;

        // Update tab buttons
        document.querySelectorAll('.tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.tab === tabName);
        });

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(`${tabName}-tab`).classList.add('active');

        // Render appropriate content
        if (tabName === 'track') {
            this.renderTrackTab();
        } else if (tabName === 'week') {
            this.renderWeekTab();
        } else if (tabName === 'reports') {
            this.renderReportsTab();
        }
    }

    addPlant(plantName = null) {
        const input = document.getElementById('plant-input');
        const name = plantName || input.value.trim();

        if (!name) return;

        this.storage.addEntry(name);
        input.value = '';

        // Clear suggestions
        document.getElementById('plant-suggestions-chips').innerHTML = '';

        // Refresh current view
        this.switchTab(this.currentTab);

        // Show feedback
        this.showFeedback(`Added ${name}`);
    }

    removePlant(id) {
        this.storage.removeEntry(id);
        this.switchTab(this.currentTab);
    }

    showFeedback(message) {
        // Simple feedback - could be enhanced with a toast notification
        console.log(message);
    }

    renderQuickAdd() {
        // Populate datalist for autocomplete
        const datalist = document.getElementById('plant-suggestions');
        datalist.innerHTML = COMMON_PLANTS
            .map(plant => `<option value="${plant}">`)
            .join('');
    }

    updateSuggestions(input) {
        const container = document.getElementById('plant-suggestions-chips');

        if (!input || input.length < 1) {
            container.innerHTML = '';
            return;
        }

        const filtered = COMMON_PLANTS.filter(plant =>
            plant.toLowerCase().includes(input.toLowerCase())
        );

        if (filtered.length === 0 || filtered.length > 10) {
            container.innerHTML = '';
            return;
        }

        container.innerHTML = filtered
            .map(plant => `<div class="plant-chip">${plant}</div>`)
            .join('');
    }

    renderTrackTab() {
        this.renderWeekProgress();
        this.renderWeeksPlants();
    }

    renderWeekProgress() {
        const weekStart = DateHelper.getWeekStart();
        const weekEnd = DateHelper.getWeekEnd();
        const entries = this.storage.getEntries(weekStart, weekEnd);

        const uniquePlants = new Set(entries.map(e => e.plant));
        const count = uniquePlants.size;
        const percentage = Math.min((count / 30) * 100, 100);

        document.getElementById('week-count').textContent = count;
        document.getElementById('progress-fill').style.width = `${percentage}%`;
    }

    renderWeeksPlants() {
        const weekStart = DateHelper.getWeekStart();
        const weekEnd = DateHelper.getWeekEnd();

        console.log('Week range:', weekStart, 'to', weekEnd);

        const entries = this.storage.getEntries(weekStart, weekEnd);
        console.log('Entries found:', entries);

        const container = document.getElementById('weeks-accordion');

        if (entries.length === 0) {
            container.innerHTML = '<div class="empty-state">No plants added this week yet</div>';
            return;
        }

        // Group entries by day
        const entriesByDay = {};
        const today = new Date();

        // Initialize all 7 days of the week
        for (let i = 0; i < 7; i++) {
            const day = new Date(weekStart);
            day.setDate(weekStart.getDate() + i);
            const dayKey = day.toDateString();
            entriesByDay[dayKey] = {
                date: day,
                entries: []
            };
        }

        // Add entries to their respective days
        entries.forEach(entry => {
            const entryDate = new Date(entry.timestamp);
            const dayKey = entryDate.toDateString();
            if (entriesByDay[dayKey]) {
                entriesByDay[dayKey].entries.push(entry);
            }
        });

        // Render accordion
        container.innerHTML = Object.values(entriesByDay)
            .map((dayData, index) => {
                const dayName = DateHelper.getDayName(dayData.date);
                const isToday = DateHelper.isSameDay(dayData.date, today);
                const label = isToday ? 'Today' : dayName;
                const count = dayData.entries.length;
                const uniqueCount = new Set(dayData.entries.map(e => e.plant)).size;

                const plantsHtml = dayData.entries.length > 0
                    ? dayData.entries
                        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                        .map(entry => `
                            <div class="plant-item">
                                <div>
                                    <div class="plant-name">${entry.plant}</div>
                                </div>
                                <button class="btn btn-small btn-remove" onclick="app.removePlant(${entry.id})">Remove</button>
                            </div>
                        `).join('')
                    : '<div class="empty-state" style="padding: 20px;">No plants</div>';

                return `
                    <div class="accordion-item ${isToday ? 'active' : ''}" data-day="${index}">
                        <div class="accordion-header" onclick="app.toggleAccordion(${index})">
                            <div>
                                <div class="accordion-day">${label}</div>
                                <div class="accordion-count">${count} plants • ${uniqueCount} unique</div>
                            </div>
                            <div class="accordion-icon">▼</div>
                        </div>
                        <div class="accordion-content">
                            <div class="accordion-plants">
                                ${plantsHtml}
                            </div>
                        </div>
                    </div>
                `;
            })
            .join('');
    }

    toggleAccordion(dayIndex) {
        const item = document.querySelector(`.accordion-item[data-day="${dayIndex}"]`);
        if (item) {
            item.classList.toggle('active');
        }
    }

    renderWeekTab() {
        const weekStart = DateHelper.getWeekStart();
        const weekEnd = DateHelper.getWeekEnd();
        const entries = this.storage.getEntries(weekStart, weekEnd);

        // Week dates
        document.getElementById('week-dates').textContent =
            `${DateHelper.formatDate(weekStart)} - ${DateHelper.formatDate(weekEnd)}`;

        // Unique count
        const uniquePlants = new Set(entries.map(e => e.plant));
        document.getElementById('unique-count').textContent = uniquePlants.size;

        // Plants by day
        this.renderPlantsByDay(entries, weekStart);

        // All unique plants
        const plantsContainer = document.getElementById('all-plants-week');
        if (uniquePlants.size === 0) {
            plantsContainer.innerHTML = '<div class="empty-state">No plants this week</div>';
        } else {
            plantsContainer.innerHTML = Array.from(uniquePlants)
                .sort()
                .map(plant => `<div class="plant-tag">${plant}</div>`)
                .join('');
        }
    }

    renderPlantsByDay(entries, weekStart) {
        const container = document.getElementById('plants-by-day');
        const plantsByDay = {};

        // Group by day
        for (let i = 0; i < 7; i++) {
            const day = new Date(weekStart);
            day.setDate(weekStart.getDate() + i);
            const dayKey = day.toDateString();
            plantsByDay[dayKey] = {
                date: day,
                plants: new Set()
            };
        }

        entries.forEach(entry => {
            const entryDate = new Date(entry.timestamp);
            const dayKey = entryDate.toDateString();
            if (plantsByDay[dayKey]) {
                plantsByDay[dayKey].plants.add(entry.plant);
            }
        });

        // Render
        container.innerHTML = Object.values(plantsByDay)
            .map(day => {
                const dayName = DateHelper.getDayName(day.date);
                const dateStr = DateHelper.formatDate(day.date);
                const isToday = DateHelper.isSameDay(day.date, new Date());
                const label = isToday ? 'Today' : `${dayName}, ${dateStr}`;

                if (day.plants.size === 0) {
                    return `
                        <div class="day-group">
                            <div class="day-header">${label} - No plants</div>
                        </div>
                    `;
                }

                const plantsHtml = Array.from(day.plants)
                    .sort()
                    .map(plant => `<div class="plant-tag">${plant}</div>`)
                    .join('');

                return `
                    <div class="day-group">
                        <div class="day-header">${label} (${day.plants.size})</div>
                        <div class="plant-tags">${plantsHtml}</div>
                    </div>
                `;
            })
            .join('');
    }

    renderReportsTab() {
        this.renderWeeklyChart();
        this.renderMonthlyStats();
        this.renderAllTimeStats();
        this.renderTopPlants();
    }

    renderWeeklyChart() {
        const container = document.getElementById('weekly-chart');
        const weeks = [];

        for (let i = 0; i < 4; i++) {
            const weekStart = new Date();
            weekStart.setDate(weekStart.getDate() - (i * 7) - weekStart.getDay() + 1);
            const weekEnd = DateHelper.getWeekEnd(weekStart);

            const entries = this.storage.getEntries(weekStart, weekEnd);
            const uniquePlants = new Set(entries.map(e => e.plant));

            weeks.unshift({
                label: i === 0 ? 'This Week' : `${DateHelper.formatDate(weekStart)}`,
                count: uniquePlants.size,
                goalMet: uniquePlants.size >= 30
            });
        }

        container.innerHTML = weeks.map(week => {
            const percentage = Math.min((week.count / 30) * 100, 100);
            const goalClass = week.goalMet ? 'goal-met' : '';
            return `
                <div class="chart-bar">
                    <div class="chart-label">${week.label}</div>
                    <div class="chart-bar-bg">
                        <div class="chart-bar-fill ${goalClass}" style="width: ${percentage}%">
                            ${week.count}
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    renderMonthlyStats() {
        const container = document.getElementById('monthly-stats');
        const months = [];

        for (let i = 0; i < 3; i++) {
            const date = new Date();
            date.setMonth(date.getMonth() - i);
            const monthStart = DateHelper.getMonthStart(date);
            const monthEnd = DateHelper.getMonthEnd(date);

            const entries = this.storage.getEntries(monthStart, monthEnd);
            const uniquePlants = new Set(entries.map(e => e.plant));

            months.push({
                name: date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
                count: uniquePlants.size
            });
        }

        container.innerHTML = months.map(month => `
            <div class="month-stat">
                <div class="month-name">${month.name}</div>
                <div class="month-count">${month.count}</div>
                <div style="font-size: 0.85em; color: #666;">unique plants</div>
            </div>
        `).join('');
    }

    renderAllTimeStats() {
        const allEntries = this.storage.getEntries();
        const uniquePlants = new Set(allEntries.map(e => e.plant));

        // Calculate weeks with goal met
        let weeksGoalMet = 0;
        let bestWeek = 0;
        const weekStart = new Date(2020, 0, 1); // Start from arbitrary date
        const now = new Date();

        let currentWeek = new Date(weekStart);
        while (currentWeek <= now) {
            const weekEnd = DateHelper.getWeekEnd(currentWeek);
            const entries = this.storage.getEntries(currentWeek, weekEnd);
            const weekUnique = new Set(entries.map(e => e.plant));

            if (weekUnique.size >= 30) weeksGoalMet++;
            if (weekUnique.size > bestWeek) bestWeek = weekUnique.size;

            currentWeek.setDate(currentWeek.getDate() + 7);
        }

        document.getElementById('total-entries').textContent = allEntries.length;
        document.getElementById('unique-plants').textContent = uniquePlants.size;
        document.getElementById('weeks-goal-met').textContent = weeksGoalMet;
        document.getElementById('best-week').textContent = bestWeek;
    }

    renderTopPlants() {
        const allEntries = this.storage.getEntries();
        const plantCounts = {};

        allEntries.forEach(entry => {
            plantCounts[entry.plant] = (plantCounts[entry.plant] || 0) + 1;
        });

        const sorted = Object.entries(plantCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10);

        const container = document.getElementById('top-plants');

        if (sorted.length === 0) {
            container.innerHTML = '<div class="empty-state">No data yet</div>';
            return;
        }

        container.innerHTML = sorted.map(([plant, count]) => `
            <div class="top-item">
                <div class="top-plant-name">${plant}</div>
                <div class="top-count">${count}x</div>
            </div>
        `).join('');
    }
}

// Initialize app
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new PlantTrackerApp();
});
