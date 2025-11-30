const API_BASE = 'http://localhost:5000/api';

let categories = [];
let expenses = [];
let summary = {};

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    setupFormHandlers();
});

// Load all data
async function loadData() {
    try {
        await Promise.all([
            loadCategories(),
            loadExpenses(),
            loadSummary()
        ]);
        updateUI();
    } catch (error) {
        console.error('Error loading data:', error);
    }
}

// Load categories
async function loadCategories() {
    const response = await fetch(`${API_BASE}/categories`);
    categories = await response.json();
    populateCategoryDropdown();
}

// Load expenses
async function loadExpenses() {
    const response = await fetch(`${API_BASE}/expenses`);
    expenses = await response.json();
}

// Load summary
async function loadSummary() {
    const response = await fetch(`${API_BASE}/summary`);
    summary = await response.json();
}

// Update UI
function updateUI() {
    updateBalance();
    updateSunGlow();
    renderGalaxy();
}

// Update balance display
function updateBalance() {
    const balanceEl = document.getElementById('balanceAmount');
    balanceEl.textContent = `₹${summary.balance?.toFixed(2) || '0.00'}`;
}

// Update sun glow based on balance
function updateSunGlow() {
    const sunGlow = document.querySelector('.sun-glow');
    const balance = summary.balance || 0;
    
    // Scale glow based on balance
    const scale = Math.min(1 + (balance / 10000), 2);
    const opacity = Math.min(0.5 + (balance / 20000), 1);
    
    sunGlow.style.width = `${200 * scale}px`;
    sunGlow.style.height = `${200 * scale}px`;
    sunGlow.style.opacity = opacity;
}

// Render galaxy with planets
function renderGalaxy() {
    const container = document.getElementById('galaxyContainer');
    
    // Remove existing planets and orbits
    const existingPlanets = container.querySelectorAll('.planet, .orbit');
    existingPlanets.forEach(el => el.remove());
    
    if (!summary.category_spending || summary.category_spending.length === 0) {
        return;
    }
    
    // Calculate orbit positions
    summary.category_spending.forEach((category, index) => {
        const spent = parseFloat(category.spent) || 0;
        
        // Calculate orbit radius based on spending (more spending = closer)
        const baseRadius = 150;
        const maxRadius = 350;
        const maxSpending = Math.max(...summary.category_spending.map(c => parseFloat(c.spent) || 0));
        const spendingRatio = maxSpending > 0 ? spent / maxSpending : 0;
        const orbitRadius = maxRadius - (spendingRatio * (maxRadius - baseRadius));
        
        // Create orbit circle
        const orbit = document.createElement('div');
        orbit.className = 'orbit';
        orbit.style.width = `${orbitRadius * 2}px`;
        orbit.style.height = `${orbitRadius * 2}px`;
        container.appendChild(orbit);
        
        // Create planet
        const planet = document.createElement('div');
        planet.className = 'planet';
        planet.dataset.categoryId = category.id;
        
        // Calculate angle for even distribution
        const angle = (index / summary.category_spending.length) * 2 * Math.PI;
        const x = Math.cos(angle) * orbitRadius;
        const y = Math.sin(angle) * orbitRadius;
        
        planet.style.transform = `translate(${x}px, ${y}px)`;
        
        // Planet body
        const planetBody = document.createElement('div');
        planetBody.className = 'planet-body';
        planetBody.style.backgroundColor = category.color || '#FF6B6B';
        planetBody.style.color = category.color || '#FF6B6B';
        
        // Brightness based on spending
        const brightness = 0.5 + (spendingRatio * 0.5);
        planetBody.style.filter = `brightness(${brightness})`;
        
        // Size based on spending
        const size = 30 + (spendingRatio * 30);
        planetBody.style.width = `${size}px`;
        planetBody.style.height = `${size}px`;
        
        // Tooltip
        const tooltip = document.createElement('div');
        tooltip.className = 'planet-tooltip';
        tooltip.innerHTML = `
            ${category.name}
            Spent: ₹${spent.toFixed(2)}
            ${category.budget > 0 ? `Budget: ₹${parseFloat(category.budget).toFixed(2)}` : ''}
        `;
        
        planet.appendChild(planetBody);
        planet.appendChild(tooltip);
        container.appendChild(planet);
        
        // Click handler
        planet.addEventListener('click', () => showCategoryExpenses(category.id, category.name));
    });
}

// Show expenses for a category
function showCategoryExpenses(categoryId, categoryName) {
    const panel = document.getElementById('expensePanel');
    const title = document.getElementById('panelTitle');
    const content = document.getElementById('panelContent');
    
    title.textContent = `${categoryName} Expenses`;
    
    const categoryExpenses = expenses.filter(e => e.category_id == categoryId);
    
    if (categoryExpenses.length === 0) {
        content.innerHTML = 'No expenses in this category yet.';
    } else {
        content.innerHTML = categoryExpenses.map(expense => `
            
                
                    ${expense.name}
                    ₹${parseFloat(expense.amount).toFixed(2)}
                
                ${formatDate(expense.created_at)}
            
        `).join('');
    }
    
    panel.classList.add('open');
}

// Close expense panel
function closeExpensePanel() {
    document.getElementById('expensePanel').classList.remove('open');
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Populate category dropdown
function populateCategoryDropdown() {
    const select = document.getElementById('expenseCategory');
    
    // Keep first two options (placeholder and "Create New")
    while (select.options.length > 2) {
        select.remove(2);
    }
    
    categories.forEach(category => {
        const option = document.createElement('option');
        option.value = category.id;
        option.textContent = category.name;
        select.appendChild(option);
    });
}

// Setup form handlers
function setupFormHandlers() {
    // Salary form
    document.getElementById('salaryForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const amount = document.getElementById('salaryAmount').value;
        
        try {
            const response = await fetch(`${API_BASE}/salaries`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ amount: parseFloat(amount) })
            });
            
            if (response.ok) {
                closeSalaryModal();
                document.getElementById('salaryForm').reset();
                await loadData();
                showNotification('Salary added successfully! 💰');
            }
        } catch (error) {
            console.error('Error adding salary:', error);
            showNotification('Error adding salary', 'error');
        }
    });
    
    // Expense form
    document.getElementById('expenseForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const name = document.getElementById('expenseName').value;
        const amount = document.getElementById('expenseAmount').value;
        const categorySelect = document.getElementById('expenseCategory');
        let categoryId = categorySelect.value;
        
        // Create new category if selected
        if (categoryId === 'new') {
            const newCategoryName = document.getElementById('newCategoryName').value;
            const newCategoryColor = document.getElementById('newCategoryColor').value;
            
            if (!newCategoryName) {
                showNotification('Please enter a category name', 'error');
                return;
            }
            
            try {
                const response = await fetch(`${API_BASE}/categories`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                        name: newCategoryName, 
                        color: newCategoryColor 
                    })
                });
                
                if (response.ok) {
                    const newCategory = await response.json();
                    categoryId = newCategory.id;
                    await loadCategories();
                } else {
                    showNotification('Error creating category', 'error');
                    return;
                }
            } catch (error) {
                console.error('Error creating category:', error);
                showNotification('Error creating category', 'error');
                return;
            }
        }
        
        // Add expense
        try {
            const response = await fetch(`${API_BASE}/expenses`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    name, 
                    amount: parseFloat(amount), 
                    category_id: categoryId 
                })
            });
            
            if (response.ok) {
                closeExpenseModal();
                document.getElementById('expenseForm').reset();
                document.getElementById('newCategoryGroup').style.display = 'none';
                await loadData();
                showNotification('Expense added successfully! 💸');
            }
        } catch (error) {
            console.error('Error adding expense:', error);
            showNotification('Error adding expense', 'error');
        }
    });
    
    // Category select change handler
    document.getElementById('expenseCategory').addEventListener('change', (e) => {
        const newCategoryGroup = document.getElementById('newCategoryGroup');
        if (e.target.value === 'new') {
            newCategoryGroup.style.display = 'block';
            document.getElementById('newCategoryName').required = true;
        } else {
            newCategoryGroup.style.display = 'none';
            document.getElementById('newCategoryName').required = false;
        }
    });
}

// Modal functions
function openSalaryModal() {
    document.getElementById('salaryModal').classList.add('open');
}

function closeSalaryModal() {
    document.getElementById('salaryModal').classList.remove('open');
}

function openExpenseModal() {
    document.getElementById('expenseModal').classList.add('open');
}

function closeExpenseModal() {
    document.getElementById('expenseModal').classList.remove('open');
}

// Notification system
function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 2rem;
        background: ${type === 'success' ? 'rgba(78, 204, 163, 0.9)' : 'rgba(245, 87, 108, 0.9)'};
        color: white;
        border-radius: 10px;
        z-index: 10000;
        animation: slideIn 0.3s ease;
        box-shadow: 0 5px 20px rgba(0, 0, 0, 0.3);
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Add animation keyframes
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(400px); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(400px); opacity: 0; }
    }
`;
document.head.appendChild(style);
