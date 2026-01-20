// Admin Panel JavaScript

let currentTab = 'dashboard';

// Check admin authentication on page load
document.addEventListener('DOMContentLoaded', function() {
    checkAdminAuth();
});

async function checkAdminAuth() {
    try {
        const response = await fetch('/api/admin/check');
        const data = await response.json();
        
        if (data.authenticated) {
            showAdminPanel();
            loadSessions();
            loadProfile();
        } else {
            showLoginScreen();
        }
    } catch (error) {
        console.error('Error checking auth:', error);
        showLoginScreen();
    }
}

function showLoginScreen() {
    document.getElementById('loginScreen').style.display = 'block';
    document.getElementById('adminPanel').style.display = 'none';
}

function showAdminPanel() {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('adminPanel').style.display = 'block';
}

// Login Handler
document.getElementById('adminLoginForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const username = document.getElementById('adminUsername').value;
    const password = document.getElementById('adminPassword').value;
    const errorDiv = document.getElementById('loginError');
    
    try {
        const response = await fetch('/api/admin/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            errorDiv.style.display = 'none';
            showAdminPanel();
            loadSessions();
            loadProfile();
            loadFeedbacks();
        } else {
            errorDiv.textContent = data.error || 'Login failed';
            errorDiv.style.display = 'block';
        }
    } catch (error) {
        errorDiv.textContent = 'Error connecting to server';
        errorDiv.style.display = 'block';
    }
});

// Logout Handler
async function adminLogout() {
    try {
        await fetch('/api/admin/logout', {
            method: 'POST'
        });
        showLoginScreen();
        document.getElementById('adminLoginForm').reset();
    } catch (error) {
        console.error('Logout error:', error);
    }
}

// Tab Navigation
function showTab(tabName) {
    currentTab = tabName;
    
    // Update tab buttons
    document.querySelectorAll('.admin-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    event.target.classList.add('active');
    
    // Update content
    document.querySelectorAll('.admin-content').forEach(content => {
        content.classList.remove('active');
    });
    
    if (tabName === 'sessions') {
        document.getElementById('sessionsTab').classList.add('active');
        loadSessions();
    } else if (tabName === 'feedback') {
        document.getElementById('feedbackTab').classList.add('active');
        loadFeedbacks();
    } else if (tabName === 'profile') {
        document.getElementById('profileTab').classList.add('active');
        loadProfile();
    }
}

// ===== Sessions =====
async function loadSessions() {
    try {
        const response = await fetch('/api/admin/sessions?limit=100');
        const data = await response.json();
        if (data.success) {
            renderSessions(data.sessions || []);
        } else {
            renderSessions([]);
        }
    } catch (error) {
        console.error('Error loading sessions:', error);
        renderSessions([]);
    }
}

function renderSessions(sessions) {
    const container = document.getElementById('sessionsList');
    if (!container) return;

    if (!sessions.length) {
        container.innerHTML = '<div class="empty-state"><i class="fas fa-history"></i><p>No sessions recorded</p></div>';
        return;
    }

    container.innerHTML = sessions.map(s => {
        return `
            <div class="admin-table-row" style="grid-template-columns: 60px 1.2fr 1.6fr 1.1fr 1.1fr 1.1fr;">
                <div>#${s.id}</div>
                <div>${s.name || ''}</div>
                <div>${s.email || ''}</div>
                <div>${s.login_time || '-'}</div>
                <div>${s.logout_time || '<span style="color:#4cd964;">Active</span>'}</div>
                <div>${s.ip_address || '-'}</div>
            </div>
        `;
    }).join('');
}

// Load Feedbacks
async function loadFeedbacks() {
    try {
        const response = await fetch('/api/admin/feedback');
        const data = await response.json();
        
        if (data.success) {
            displayFeedbacks(data.feedbacks);
        }
    } catch (error) {
        console.error('Error loading feedbacks:', error);
        document.getElementById('feedbackList').innerHTML = 
            '<div class="empty-state"><i class="fas fa-exclamation-triangle"></i><p>Error loading feedbacks</p></div>';
    }
}

// Display Feedbacks
function displayFeedbacks(feedbacks) {
    const feedbackList = document.getElementById('feedbackList');
    
    if (feedbacks.length === 0) {
        feedbackList.innerHTML = 
            '<div class="empty-state"><i class="fas fa-inbox"></i><p>No feedbacks yet</p></div>';
        return;
    }
    
    feedbackList.innerHTML = feedbacks.map(feedback => {
        const status = feedback.status || 'new';
        const rating = feedback.rating ? '⭐'.repeat(parseInt(feedback.rating)) : 'N/A';
        const date = new Date(feedback.timestamp).toLocaleDateString();
        
        return `
            <div class="feedback-row">
                <div>#${feedback.id}</div>
                <div>${feedback.name || 'Anonymous'}</div>
                <div class="message-preview" title="${feedback.message}">${feedback.message.substring(0, 50)}...</div>
                <div>${feedback.email || 'N/A'}</div>
                <div class="rating-stars">${rating}</div>
                <div>
                    <span class="status-badge status-${status}">${status}</span>
                </div>
                <div class="action-buttons">
                    <button class="btn-small btn-mark-read" onclick="updateFeedbackStatus(${feedback.id}, 'read')" title="Mark as Read">
                        <i class="fas fa-check"></i>
                    </button>
                    <button class="btn-small btn-delete" onclick="deleteFeedback(${feedback.id})" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// Update Feedback Status
async function updateFeedbackStatus(feedbackId, status) {
    try {
        const response = await fetch(`/api/admin/feedback/${feedbackId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status })
        });
        
        const data = await response.json();
        
        if (data.success) {
            loadFeedbacks();
        } else {
            alert('Error updating feedback status');
        }
    } catch (error) {
        console.error('Error updating status:', error);
        alert('Error updating feedback status');
    }
}

// Delete Feedback
async function deleteFeedback(feedbackId) {
    if (!confirm('Are you sure you want to delete this feedback?')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/admin/feedback/${feedbackId}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.success) {
            loadFeedbacks();
        } else {
            alert('Error deleting feedback');
        }
    } catch (error) {
        console.error('Error deleting feedback:', error);
        alert('Error deleting feedback');
    }
}

// Load Profile
async function loadProfile() {
    try {
        const response = await fetch('/api/admin/profile');
        const data = await response.json();
        
        if (data.success) {
            const profile = data.profile;
            document.getElementById('profileName').value = profile.name || 'Admin';
            document.getElementById('profileEmail').value = profile.email || 'admin@smartcrop.in';
            document.getElementById('profilePhone').value = profile.phone || '';
            document.getElementById('profileBio').value = profile.bio || 'SmartCrop Administrator';
            document.getElementById('adminName').textContent = profile.name || 'Admin';
        }
    } catch (error) {
        console.error('Error loading profile:', error);
    }
}

// Save Profile
document.getElementById('profileForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const profileData = {
        name: document.getElementById('profileName').value,
        email: document.getElementById('profileEmail').value,
        phone: document.getElementById('profilePhone').value,
        bio: document.getElementById('profileBio').value
    };
    
    try {
        const response = await fetch('/api/admin/profile', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(profileData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Profile updated successfully!');
            document.getElementById('adminName').textContent = profileData.name;
        } else {
            alert('Error updating profile');
        }
    } catch (error) {
        console.error('Error saving profile:', error);
        alert('Error saving profile');
    }
});

