// ==========================================
// İLAÇ DOLABI YÖNETİM SİSTEMİ - FRONTEND
// ==========================================

// Global state
let medicines = [];
let currentFilter = 'all';
let currentSearch = '';
let selectedMedicineId = null;

// DOM Elements
const medicinesTableBody = document.getElementById('medicinesTableBody');
const searchInput = document.getElementById('searchInput');
const filterBtns = document.querySelectorAll('.filter-btn');
const addMedicineBtn = document.getElementById('addMedicineBtn');
const addMedicineModal = document.getElementById('addMedicineModal');
const addMedicineForm = document.getElementById('addMedicineForm');
const dispenseMedicineModal = document.getElementById('dispenseMedicineModal');
const confirmDispenseBtn = document.getElementById('confirmDispenseBtn');
const excelUpload = document.getElementById('excelUpload');
const exportExcelBtn = document.getElementById('exportExcelBtn');
const runCheckBtn = document.getElementById('runCheckBtn');
const logoutBtn = document.getElementById('logoutBtn');
const themeToggle = document.getElementById('themeToggle');
const markAllReadBtn = document.getElementById('markAllReadBtn');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    loadDashboard();
    loadMedicines();
    loadNotifications();
    setupEventListeners();

    // Auto refresh every 30 seconds
    setInterval(() => {
        loadDashboard();
        loadMedicines();
        loadNotifications();
    }, 30000);
});

// ========== AUTH ==========

async function checkAuth() {
    try {
        const response = await fetch('/api/auth/check-auth');
        const data = await response.json();

        if (!data.authenticated) {
            window.location.href = '/login.html';
        }
    } catch (error) {
        console.error('Auth check error:', error);
        window.location.href = '/login.html';
    }
}

async function logout() {
    try {
        await fetch('/api/auth/logout', { method: 'POST' });
        window.location.href = '/login.html';
    } catch (error) {
        console.error('Logout error:', error);
    }
}

// ========== DATA LOADING ==========

async function loadDashboard() {
    try {
        const response = await fetch('/api/medicines/stats/dashboard');
        const data = await response.json();

        if (data.success) {
            const stats = data.data.stats;

            document.getElementById('totalMedicines').textContent = stats.total_medicines;
            document.getElementById('totalPills').textContent = stats.total_pills.toLocaleString('tr-TR');
            document.getElementById('expiringSoon').textContent = stats.expiring_soon;
            document.getElementById('criticalStock').textContent = stats.critical_stock;
            if (document.getElementById('outOfStock')) {
                document.getElementById('outOfStock').textContent = stats.out_of_stock;
            }
        } else {
            console.error('Dashboard error:', data.message);
        }
    } catch (error) {
        console.error('Dashboard load error:', error);
        // Don't show notification to avoid spam on auto-refresh
    }
}

async function loadMedicines() {
    try {
        const params = new URLSearchParams();
        if (currentSearch) params.append('search', currentSearch);
        if (currentFilter !== 'all') params.append('filter', currentFilter);

        const response = await fetch(`/api/medicines?${params}`);
        const data = await response.json();

        if (data.success) {
            medicines = data.data;
            renderMedicines();
        }
    } catch (error) {
        console.error('Medicines load error:', error);
        showNotification('İlaçlar yüklenemedi', 'error');
    }
}

async function loadNotifications() {
    try {
        const response = await fetch('/api/medicines/notifications/unread');
        const data = await response.json();

        if (data.success) {
            const notifications = data.data;
            const container = document.getElementById('notificationsContainer');
            const list = document.getElementById('notificationsList');

            if (notifications.length > 0) {
                container.classList.remove('hidden');
                list.innerHTML = notifications.map(n => `
          <div style="padding: var(--spacing-md); background: var(--bg-secondary); border-radius: var(--border-radius); margin-bottom: var(--spacing-sm);">
            <div style="display: flex; justify-content: space-between; align-items: start;">
              <div>
                <strong>${n.medicine_name}</strong>
                <p style="color: var(--text-secondary); margin-top: var(--spacing-xs); font-size: 0.875rem;">
                  ${n.message}
                </p>
                <small style="color: var(--text-tertiary);">${formatDate(n.created_at)}</small>
              </div>
              <button class="btn btn-sm btn-secondary" onclick="markNotificationRead(${n.id})">
                ✓
              </button>
            </div>
          </div>
        `).join('');
            } else {
                container.classList.add('hidden');
            }
        }
    } catch (error) {
        console.error('Notifications load error:', error);
    }
}

// ========== RENDERING ==========

function renderMedicines() {
    if (medicines.length === 0) {
        medicinesTableBody.innerHTML = `
      <tr>
        <td colspan="7">
          <div class="empty-state">
            <div class="empty-state-icon">🔍</div>
            <h4 class="empty-state-title">İlaç bulunamadı</h4>
            <p class="empty-state-description">Arama kriterlerinize uygun ilaç yok</p>
          </div>
        </td>
      </tr>
    `;
        return;
    }

    medicinesTableBody.innerHTML = medicines.map(medicine => {
        const statusText = getStatusText(medicine.status);
        const statusClass = `status-${medicine.status}`;
        const daysText = medicine.days_until_expiry >= 0
            ? `${medicine.days_until_expiry} gün kaldı`
            : `${Math.abs(medicine.days_until_expiry)} gün geçti`;

        return `
      <tr>
        <td><strong>${medicine.name}</strong></td>
        <td>${medicine.box_count}</td>
        <td>${medicine.pills_in_current_box} / ${medicine.pills_per_box}</td>
        <td><strong>${medicine.total_pills.toLocaleString('tr-TR')}</strong></td>
        <td>
          ${formatDate(medicine.expiration_date)}
          <br>
          <small style="color: var(--text-secondary);">${daysText}</small>
        </td>
        <td>
          <span class="status-badge ${statusClass}">
            ${statusText}
          </span>
        </td>
        <td>
          <div style="display: flex; gap: var(--spacing-xs);">
            <button 
              class="btn btn-sm btn-primary" 
              onclick="openDispenseMedicineModal(${medicine.id})"
              ${medicine.total_pills <= 0 ? 'disabled' : ''}
              title="İlaç Ver"
            >
              💊 Ver
            </button>
            <button 
              class="btn btn-sm btn-success" 
              onclick="addBox(${medicine.id})"
              title="1 Kutu Ekle"
            >
              📦 Ekle
            </button>
          </div>
        </td>
      </tr>
    `;
    }).join('');
}

// ========== MEDICINE OPERATIONS ==========

async function addMedicine(formData) {
    try {
        const response = await fetch('/api/medicines', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });

        const data = await response.json();

        if (data.success) {
            showNotification(data.message, 'success');
            closeAddMedicineModal();
            loadDashboard();
            loadMedicines();
        } else {
            showNotification(data.message, 'error');
        }
    } catch (error) {
        console.error('Add medicine error:', error);
        showNotification('İlaç eklenirken bir hata oluştu', 'error');
    }
}

async function addBox(id) {
    try {
        const response = await fetch(`/api/medicines/${id}/add-box`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (data.success) {
            showNotification(data.message, 'success');
            loadDashboard();
            loadMedicines();
        } else {
            showNotification(data.message, 'error');
        }
    } catch (error) {
        console.error('Add box error:', error);
        showNotification('Kutu eklenirken bir hata oluştu', 'error');
    }
}

async function dispenseMedicine(id) {
    try {
        const response = await fetch(`/api/medicines/${id}/dispense`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (data.success) {
            showNotification(data.message, 'success');
            closeDispenseMedicineModal();
            loadDashboard();
            loadMedicines();
        } else {
            showNotification(data.message, 'error');
        }
    } catch (error) {
        console.error('Dispense medicine error:', error);
        showNotification('İlaç verilirken bir hata oluştu', 'error');
    }
}

// ========== EXCEL OPERATIONS ==========

async function uploadExcel(file) {
    try {
        const formData = new FormData();
        formData.append('file', file);

        showNotification('Excel dosyası yükleniyor...', 'info');

        const response = await fetch('/api/excel/upload', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (data.success) {
            const summary = data.data;
            let message = `${summary.added} yeni ilaç eklendi, ${summary.updated} ilaç güncellendi.`;

            if (summary.errors) {
                message += `\n${summary.errors.length} hata oluştu.`;
            }

            showNotification(message, 'success');
            loadDashboard();
            loadMedicines();
        } else {
            showNotification(data.message, 'error');
        }
    } catch (error) {
        console.error('Excel upload error:', error);
        showNotification('Excel yüklenirken bir hata oluştu', 'error');
    } finally {
        // Reset input
        excelUpload.value = '';
    }
}

async function exportExcel() {
    try {
        showNotification('Excel dosyası oluşturuluyor...', 'info');

        const response = await fetch('/api/excel/export');

        if (response.ok) {
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `ilac-listesi-${new Date().toISOString().split('T')[0]}.xlsx`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);

            showNotification('Excel dosyası indirildi', 'success');
        } else {
            showNotification('Excel oluşturulamadı', 'error');
        }
    } catch (error) {
        console.error('Excel export error:', error);
        showNotification('Excel oluşturulurken bir hata oluştu', 'error');
    }
}

async function runManualCheck() {
    try {
        showNotification('Manuel kontrol başlatılıyor...', 'info');

        const response = await fetch('/api/run-check', {
            method: 'POST'
        });

        const data = await response.json();

        if (data.success) {
            showNotification('Manuel kontrol tamamlandı. Bildirimler kontrol ediliyor...', 'success');

            // Reload data after 2 seconds
            setTimeout(() => {
                loadDashboard();
                loadMedicines();
                loadNotifications();
            }, 2000);
        } else {
            showNotification(data.message, 'error');
        }
    } catch (error) {
        console.error('Manual check error:', error);
        showNotification('Kontrol yapılırken bir hata oluştu', 'error');
    }
}

// ========== NOTIFICATIONS ==========

async function markNotificationRead(id) {
    try {
        await fetch(`/api/medicines/notifications/${id}/read`, {
            method: 'PUT'
        });
        loadNotifications();
    } catch (error) {
        console.error('Mark notification error:', error);
    }
}

async function markAllNotificationsRead() {
    try {
        await fetch('/api/medicines/notifications/read-all', {
            method: 'PUT'
        });
        loadNotifications();
        showNotification('Tüm bildirimler okundu işaretlendi', 'success');
    } catch (error) {
        console.error('Mark all notifications error:', error);
    }
}

// ========== MODALS ==========

function openAddMedicineModal() {
    addMedicineModal.classList.remove('hidden');
    document.getElementById('medicineName').focus();
}

function closeAddMedicineModal() {
    addMedicineModal.classList.add('hidden');
    addMedicineForm.reset();
}

function openDispenseMedicineModal(id) {
    const medicine = medicines.find(m => m.id === id);
    if (!medicine) return;

    selectedMedicineId = id;
    document.getElementById('dispenseMedicineName').textContent = medicine.name;
    dispenseMedicineModal.classList.remove('hidden');
}

function closeDispenseMedicineModal() {
    dispenseMedicineModal.classList.add('hidden');
    selectedMedicineId = null;
}

// ========== EVENT LISTENERS ==========

function setupEventListeners() {
    // Search
    searchInput.addEventListener('input', (e) => {
        currentSearch = e.target.value;
        loadMedicines();
    });

    // Filters
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            loadMedicines();
        });
    });

    // Add Medicine
    addMedicineBtn.addEventListener('click', openAddMedicineModal);

    addMedicineForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const formData = {
            name: document.getElementById('medicineName').value.trim(),
            box_count: parseInt(document.getElementById('boxCount').value),
            pills_per_box: parseInt(document.getElementById('pillsPerBox').value),
            expiration_date: document.getElementById('expirationDate').value
        };

        addMedicine(formData);
    });

    // Dispense Medicine
    confirmDispenseBtn.addEventListener('click', () => {
        if (selectedMedicineId) {
            dispenseMedicine(selectedMedicineId);
        }
    });

    // Excel Upload
    excelUpload.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            uploadExcel(file);
        }
    });

    // Excel Export
    exportExcelBtn.addEventListener('click', exportExcel);

    // Manual Check
    runCheckBtn.addEventListener('click', runManualCheck);

    // Logout
    logoutBtn.addEventListener('click', logout);

    // Theme Toggle
    themeToggle.addEventListener('click', toggleTheme);

    // Mark All Read
    markAllReadBtn.addEventListener('click', markAllNotificationsRead);

    // Close modals on overlay click
    addMedicineModal.addEventListener('click', (e) => {
        if (e.target === addMedicineModal) {
            closeAddMedicineModal();
        }
    });

    dispenseMedicineModal.addEventListener('click', (e) => {
        if (e.target === dispenseMedicineModal) {
            closeDispenseMedicineModal();
        }
    });

    // Escape key to close modals
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeAddMedicineModal();
            closeDispenseMedicineModal();
        }
    });
}

// ========== UTILITIES ==========

function getStatusText(status) {
    const texts = {
        'normal': 'Normal',
        'critical_stock': 'Kritik Stok',
        'expiring_soon': 'SKT Yaklaşıyor',
        'expired': 'Süresi Geçti',
        'out_of_stock': 'Tükendi'
    };
    return texts[status] || 'Bilinmiyor';
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;

    const titles = {
        success: '✅ Başarılı',
        error: '❌ Hata',
        warning: '⚠️ Uyarı',
        info: 'ℹ️ Bilgi'
    };

    notification.innerHTML = `
    <div class="notification-title">${titles[type] || 'Bilgi'}</div>
    <div class="notification-message">${message}</div>
  `;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideInRight 0.3s reverse';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 4000);
}

function toggleTheme() {
    const html = document.documentElement;
    const currentTheme = html.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

    html.setAttribute('data-theme', newTheme);
    themeToggle.textContent = newTheme === 'dark' ? '☀️' : '🌙';

    localStorage.setItem('theme', newTheme);
}

// Load saved theme
const savedTheme = localStorage.getItem('theme') || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);
themeToggle.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
