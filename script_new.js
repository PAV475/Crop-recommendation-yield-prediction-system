// ===== Global Variables =====
let yieldChart = null;
let currentPage = 'dashboard';
let isUserMenuOpen = false;

// ===== Initialize App =====
document.addEventListener('DOMContentLoaded', async function() {
    // Check login state first - wait for it to complete
    const isAuthenticated = await checkLoginState();
    
    // Only initialize app if user is authenticated
    if (isAuthenticated) {
        initializeApp();
        loadDashboardData();
    } else {
        // If not authenticated and on dashboard, redirect will happen in checkLoginState
        // Don't initialize app if redirecting
        if (window.location.pathname === '/' || window.location.pathname === '/index.html') {
            // Redirect is happening, don't initialize
            return;
        }
    }
});

// ===== User Profile Dropdown & Modal =====
function toggleUserMenu(event) {
    if (event) {
        event.stopPropagation();
        event.preventDefault();
    }
    const dropdown = document.getElementById('userDropdown');
    const trigger = document.querySelector('.user-menu');
    if (!dropdown || !trigger) return;

    const shouldOpen = !dropdown.classList.contains('open');
    closeUserMenu();
    if (shouldOpen) {
        dropdown.classList.add('open');
        trigger.classList.add('active');
        isUserMenuOpen = true;
    }
}

function closeUserMenu() {
    const dropdown = document.getElementById('userDropdown');
    const trigger = document.querySelector('.user-menu');
    if (dropdown) dropdown.classList.remove('open');
    if (trigger) trigger.classList.remove('active');
    isUserMenuOpen = false;
}

document.addEventListener('click', function (e) {
    if (!isUserMenuOpen) return;
    const menu = document.querySelector('.user-menu');
    const dropdown = document.getElementById('userDropdown');
    if (!menu || !dropdown) return;
    if (!menu.contains(e.target) && !dropdown.contains(e.target)) {
        closeUserMenu();
    }
});

function viewProfile(event) {
    if (event) event.preventDefault();
    // For now, just open the edit modal prefilled – acts as view + edit
    openProfileModal();
}

function openChangePassword(event) {
    if (event) event.preventDefault();
    closeUserMenu();
    openChangePasswordModal();
}

function openProfileModal(event) {
    if (event) event.preventDefault();
    closeUserMenu();

    const modal = document.getElementById('profileModal');
    if (!modal) return;

    // Prefill from localStorage/auth
    const name = localStorage.getItem('userName') || 'Pavitra';
    const email = localStorage.getItem('userEmail') || '';
    const storedProfile = JSON.parse(localStorage.getItem('userProfile') || '{}');

    const nameInput = document.getElementById('profileName');
    const emailInput = document.getElementById('profileEmail');
    const phoneInput = document.getElementById('profilePhone');
    const locationInput = document.getElementById('profileLocation');

    if (nameInput) nameInput.value = storedProfile.name || name;
    if (emailInput) emailInput.value = storedProfile.email || email;
    if (phoneInput) phoneInput.value = storedProfile.phone || '';
    if (locationInput) locationInput.value = storedProfile.location || '';

    // Load avatar preview if stored
    const avatarData = storedProfile.avatarData;
    const preview = document.getElementById('profilePhotoPreview');
    if (preview) {
        preview.innerHTML = '';
        if (avatarData) {
            const img = document.createElement('img');
            img.src = avatarData;
            preview.appendChild(img);
        } else {
            preview.innerHTML = '<i class="fas fa-user"></i>';
        }
    }

    // Keep navbar avatar in sync with stored photo
    updateUserAvatar(avatarData || null);

    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');

    const firstInput = document.getElementById('profileName');
    if (firstInput) {
        firstInput.focus();
    }
}

function closeProfileModal() {
    const modal = document.getElementById('profileModal');
    if (modal) {
        modal.classList.remove('active');
        modal.setAttribute('aria-hidden', 'true');
    }

    const userMenuButton = document.querySelector('.user-menu');
    if (userMenuButton) {
        userMenuButton.focus();
    }
}

function updateUserAvatar(avatarData) {
    const avatar = document.querySelector('.user-avatar');
    if (!avatar) return;

    avatar.innerHTML = '';

    if (avatarData) {
        const img = document.createElement('img');
        img.src = avatarData;
        img.alt = 'Profile photo';
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'cover';
        img.style.borderRadius = '50%';
        avatar.appendChild(img);
    } else {
        avatar.innerHTML = '<i class="fas fa-user"></i>';
    }
}

function openChangePasswordModal() {
    const modal = document.getElementById('changePasswordModal');
    if (!modal) return;

    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');

    const firstInput = document.getElementById('currentPassword');
    if (firstInput) {
        firstInput.focus();
    }
}

function closeChangePasswordModal() {
    const modal = document.getElementById('changePasswordModal');
    if (modal) {
        modal.classList.remove('active');
        modal.setAttribute('aria-hidden', 'true');
    }

    const userMenuButton = document.querySelector('.user-menu');
    if (userMenuButton) {
        userMenuButton.focus();
    }
}

document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
        closeProfileModal();
        closeChangePasswordModal();
        closeUserMenu();
    }
});

// Profile photo preview
document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'profilePhotoInput') {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
            showProfileToast('Image size should be less than 2MB.', 'error');
            return;
        }
        const reader = new FileReader();
        reader.onload = function (ev) {
            const preview = document.getElementById('profilePhotoPreview');
            if (preview) {
                preview.innerHTML = '';
                const img = document.createElement('img');
                img.src = ev.target.result;
                preview.appendChild(img);
            }
            const storedProfile = JSON.parse(localStorage.getItem('userProfile') || '{}');
            storedProfile.avatarData = ev.target.result;
            localStorage.setItem('userProfile', JSON.stringify(storedProfile));

            // Update navbar avatar immediately
            updateUserAvatar(ev.target.result);
        };
        reader.readAsDataURL(file);
    }
});

// Profile & Change Password form submit
document.addEventListener('submit', async function (e) {
    if (e.target && e.target.id === 'profileForm') {
        e.preventDefault();

        const name = document.getElementById('profileName').value.trim();
        const email = document.getElementById('profileEmail').value.trim();
        const phone = document.getElementById('profilePhone').value.trim();
        const locationVal = document.getElementById('profileLocation').value.trim();

        if (!name || !email) {
            showProfileToast('Name and email are required.', 'error');
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            showProfileToast('Please enter a valid email address.', 'error');
            return;
        }

        const existing = JSON.parse(localStorage.getItem('userProfile') || '{}');
        const updatedProfile = {
            ...existing,
            name,
            email,
            phone,
            location: locationVal
        };
        localStorage.setItem('userProfile', JSON.stringify(updatedProfile));
        localStorage.setItem('userName', name);
        localStorage.setItem('userEmail', email);
        updateUserName(name);

        closeProfileModal();
        showProfileToast('Profile updated successfully.', 'success');
    } else if (e.target && e.target.id === 'changePasswordForm') {
        e.preventDefault();

        const currentPassword = document.getElementById('currentPassword').value.trim();
        const newPassword = document.getElementById('newPassword').value.trim();
        const confirmNewPassword = document.getElementById('confirmNewPassword').value.trim();

        if (!currentPassword || !newPassword || !confirmNewPassword) {
            showProfileToast('All password fields are required.', 'error');
            return;
        }

        if (newPassword.length < 6) {
            showProfileToast('New password must be at least 6 characters.', 'error');
            return;
        }

        if (newPassword !== confirmNewPassword) {
            showProfileToast('New password and confirmation do not match.', 'error');
            return;
        }

        try {
            const response = await fetch('/api/auth/change-password', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({
                    currentPassword,
                    newPassword
                })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                const errorMsg = data && data.error ? data.error : 'Failed to update password.';
                showProfileToast(errorMsg, 'error');
                return;
            }

            // Clear fields on success
            document.getElementById('currentPassword').value = '';
            document.getElementById('newPassword').value = '';
            document.getElementById('confirmNewPassword').value = '';

            closeChangePasswordModal();
            showProfileToast('Password updated successfully.', 'success');
        } catch (error) {
            console.error('Change password error:', error);
            showProfileToast('An unexpected error occurred. Please try again.', 'error');
        }
    }
});

function showProfileToast(message, type) {
    const container = document.getElementById('profileToastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'profile-toast' + (type === 'error' ? ' profile-toast-error' : '');
    toast.innerHTML = `
        <i class="fas ${type === 'error' ? 'fa-exclamation-circle' : 'fa-check-circle'}"></i>
        <span>${message}</span>
    `;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(40px)';
        setTimeout(() => toast.remove(), 220);
    }, 2600);
}

async function checkLoginState() {
    const currentPath = window.location.pathname;
    
    // Don't check auth on login/signup pages
    if (currentPath === '/login' || currentPath === '/signup' || currentPath === '/auth' || 
        currentPath === '/login.html' || currentPath === '/signup.html') {
        return true; // Allow access to auth pages
    }
    
    try {
        // Check authentication with backend
        const response = await fetch('/api/auth/check', {
            method: 'GET',
            credentials: 'include' // Important for session cookies
        });
        
        const data = await response.json();
        
        if (data.authenticated) {
            // User is logged in
            const userName = data.user.name || localStorage.getItem('userName') || 'Pavitra';
            localStorage.setItem('isLoggedIn', 'true');
            localStorage.setItem('userEmail', data.user.email);
            localStorage.setItem('userName', userName);
            updateUserName(userName);

            // Load avatar from stored profile if available
            const storedProfile = JSON.parse(localStorage.getItem('userProfile') || '{}');
            if (storedProfile.avatarData) {
                updateUserAvatar(storedProfile.avatarData);
            } else {
                updateUserAvatar(null);
            }

            return true;
        } else {
            // User is not logged in
            localStorage.removeItem('isLoggedIn');
            localStorage.removeItem('userEmail');
            localStorage.removeItem('userName');
            
            // If trying to access dashboard, redirect to login
            if (currentPath === '/' || currentPath === '/index.html' || currentPath === '') {
                window.location.href = '/login';
                return false;
            }
            return false;
        }
    } catch (error) {
        console.error('Auth check error:', error);
        // Fallback to localStorage check
        const isLoggedIn = localStorage.getItem('isLoggedIn');
        if (!isLoggedIn && (currentPath === '/' || currentPath === '/index.html' || currentPath === '')) {
            window.location.href = '/login';
            return false;
        }
        
        if (isLoggedIn) {
            const userName = localStorage.getItem('userName') || 'Pavitra';
            updateUserName(userName);
            return true;
        }
        return false;
    }
}

function updateUserName(name) {
    // Update welcome message
    const welcomeHeader = document.querySelector('.page-header h1');
    if (welcomeHeader) {
        welcomeHeader.textContent = `Welcome, ${name}`;
    }
    
    // Update user name in navigation
    const userNameElement = document.querySelector('.user-name');
    if (userNameElement) {
        userNameElement.textContent = name;
    }
}

// ===== Charts =====
function initializeCharts() {
    // Initialize yield chart for dashboard
    const ctx = document.getElementById('yieldChart');
    if (ctx) {
        yieldChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Dec'],
                datasets: [{
                    label: 'Yield Trend',
                    data: [18, 20, 22, 24, 26, 28],
                    borderColor: '#00ff88',
                    backgroundColor: 'rgba(0, 255, 136, 0.1)',
                    tension: 0.4,
                    fill: true,
                    borderWidth: 3,
                    pointRadius: 4,
                    pointBackgroundColor: '#00ff88',
                    pointBorderColor: '#051a0d',
                    pointBorderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 30,
                        ticks: {
                            color: '#b8e6d0',
                            font: {
                                size: 10
                            }
                        },
                        grid: {
                            color: 'rgba(26, 92, 58, 0.3)'
                        }
                    },
                    x: {
                        ticks: {
                            color: '#b8e6d0',
                            font: {
                                size: 10
                            }
                        },
                        grid: {
                            color: 'rgba(26, 92, 58, 0.3)'
                        }
                    }
                }
            }
        });
    }
}

function initializeApp() {
    // Setup navigation
    setupNavigation();
    
    // Show dashboard page by default (user is authenticated)
    setTimeout(() => {
        showPage('dashboard');
    }, 200);
    
    // Initialize charts (with delay to ensure DOM is ready)
    setTimeout(() => {
        initializeCharts();
    }, 300);
    
    // Setup market price form
    setupMarketPriceForm();
    
    // Setup crop recommendation form
    setTimeout(() => {
        setupCropRecommendationForm();
    }, 400);
    
    // Setup yield prediction form
    setTimeout(() => {
        setupYieldPredictionForm();
    }, 500);
    
    // Auto-populate yield prediction form with recommended crop
    populateYieldFormFromRecommendation();
}

// Removed updateMarketPriceSubtitle - no longer needed with form-based approach

function populateYieldFormFromRecommendation() {
    const lastRecommendation = localStorage.getItem('lastRecommendation');
    const recommendedCrop = localStorage.getItem('recommendedCrop');
    
    if (!lastRecommendation || !recommendedCrop) {
        return;
    }
    
    try {
        const recommendation = JSON.parse(lastRecommendation);
        
        // Auto-fill crop dropdown
        const cropSelect = document.getElementById('yieldCrop');
        if (cropSelect && recommendedCrop) {
            cropSelect.value = recommendedCrop;
        }
        
        // Auto-fill other fields from recommendation if available
        if (recommendation.input_data) {
            const inputData = recommendation.input_data;
            
            // Fill soil parameters
            if (inputData.N !== undefined) {
                const nInput = document.getElementById('yieldN');
                if (nInput) nInput.value = Math.round(inputData.N);
            }
            if (inputData.P !== undefined) {
                const pInput = document.getElementById('yieldP');
                if (pInput) pInput.value = Math.round(inputData.P);
            }
            if (inputData.K !== undefined) {
                const kInput = document.getElementById('yieldK');
                if (kInput) kInput.value = Math.round(inputData.K);
            }
            if (inputData.pH !== undefined) {
                const phInput = document.getElementById('yieldPh');
                if (phInput) phInput.value = inputData.pH.toFixed(1);
            }
            if (inputData.Organic_Carbon !== undefined) {
                const ocInput = document.getElementById('yieldOrganicCarbon');
                if (ocInput) ocInput.value = inputData.Organic_Carbon.toFixed(1);
            }
            
            // Fill weather parameters
            if (inputData.Temperature !== undefined) {
                const tempInput = document.getElementById('yieldTemperature');
                if (tempInput) tempInput.value = Math.round(inputData.Temperature);
            }
            if (inputData.Humidity !== undefined) {
                const humidityInput = document.getElementById('yieldHumidity');
                if (humidityInput) humidityInput.value = Math.round(inputData.Humidity);
            }
            if (inputData.Rainfall !== undefined) {
                const rainfallInput = document.getElementById('yieldRainfall');
                if (rainfallInput) rainfallInput.value = Math.round(inputData.Rainfall);
            }
        }
        
        // Show notice that this is for recommended crop
        showYieldRecommendationNotice(recommendedCrop);
        
    } catch (error) {
        console.error('Error parsing recommendation:', error);
    }
}

function showYieldRecommendationNotice(cropName) {
    // Remove existing notice if any
    const existingNotice = document.getElementById('yieldRecommendationNotice');
    if (existingNotice) {
        existingNotice.remove();
    }
    
    // Create notice
    const notice = document.createElement('div');
    notice.id = 'yieldRecommendationNotice';
    notice.style.cssText = `
        background: rgba(0, 255, 136, 0.15);
        border: 1px solid var(--primary-green);
        border-left: 4px solid var(--primary-green);
        border-radius: 8px;
        padding: 1rem;
        margin-bottom: 1.5rem;
        color: var(--text-light);
        font-size: 0.95rem;
    `;
    notice.innerHTML = `
        <div style="display: flex; align-items: center; gap: 0.75rem;">
            <i class="fas fa-info-circle" style="color: var(--primary-green); font-size: 1.2rem;"></i>
            <div>
                <strong style="color: var(--primary-green);">Recommended Crop:</strong> 
                The form is pre-filled for <strong style="color: var(--primary-green);">${cropName}</strong> based on your crop recommendation.
                You can modify the values or click Submit to see the yield prediction.
            </div>
        </div>
    `;
    
    // Insert notice at the top of the form
    const form = document.getElementById('yieldPredictionForm');
    if (form) {
        form.insertBefore(notice, form.firstChild);
    }
}

function loadRecommendedCropForYield() {
    // Get recommended crop data
    const recommendedCrop = localStorage.getItem('recommendedCrop');
    const recommendedData = localStorage.getItem('recommendedCropData');
    
    if (recommendedCrop && recommendedData) {
        try {
            const data = JSON.parse(recommendedData);
            
            // Auto-fill the yield prediction form with recommended crop data
            const cropSelect = document.getElementById('yieldCrop');
            if (cropSelect && data.crop) {
                cropSelect.value = data.crop;
            }
            
            // Auto-fill other fields if available
            if (data.nitrogen) {
                const nInput = document.getElementById('yieldN');
                if (nInput) nInput.value = data.nitrogen;
            }
            
            if (data.phosphorus) {
                const pInput = document.getElementById('yieldP');
                if (pInput) pInput.value = data.phosphorus;
            }
            
            if (data.potassium) {
                const kInput = document.getElementById('yieldK');
                if (kInput) kInput.value = data.potassium;
            }
            
            if (data.ph) {
                const phInput = document.getElementById('yieldPh');
                if (phInput) phInput.value = data.ph;
            }
            
            if (data.organicCarbon) {
                const ocInput = document.getElementById('yieldOrganicCarbon');
                if (ocInput) ocInput.value = data.organicCarbon;
            }
            
            if (data.temperature) {
                const tempInput = document.getElementById('yieldTemperature');
                if (tempInput) tempInput.value = data.temperature;
            }
            
            if (data.humidity) {
                const humInput = document.getElementById('yieldHumidity');
                if (humInput) humInput.value = data.humidity;
            }
            
            if (data.rainfall) {
                const rainInput = document.getElementById('yieldRainfall');
                if (rainInput) rainInput.value = data.rainfall;
            }
            
            if (data.district) {
                const stateSelect = document.getElementById('yieldState');
                if (stateSelect) {
                    // Try to match district to state
                    if (data.district.includes('Karnataka') || !stateSelect.value) {
                        stateSelect.value = 'Karnataka';
                    }
                }
            }
            
            // Show notification that form is pre-filled with recommended crop
            showYieldRecommendationNotice(data.crop);
            
        } catch (error) {
            console.error('Error loading recommended crop data:', error);
        }
    }
}

function showYieldRecommendationNotice(cropName) {
    // Create or update a notice in the yield prediction page
    const yieldPage = document.getElementById('yield-prediction');
    if (!yieldPage) return;
    
    // Remove existing notice
    const existingNotice = document.getElementById('yieldRecommendationNotice');
    if (existingNotice) {
        existingNotice.remove();
    }
    
    // Create new notice
    const notice = document.createElement('div');
    notice.id = 'yieldRecommendationNotice';
    notice.style.cssText = `
        background: rgba(0, 255, 136, 0.15);
        border: 1px solid var(--primary-green);
        border-radius: 8px;
        padding: 1rem;
        margin-bottom: 1.5rem;
        text-align: center;
        color: var(--text-light);
        animation: slideDown 0.3s ease;
    `;
    notice.innerHTML = `
        <i class="fas fa-info-circle" style="color: var(--primary-green); margin-right: 0.5rem;"></i>
        <strong style="color: var(--primary-green);">Form pre-filled with your recommended crop: ${cropName}</strong>
        <p style="margin: 0.5rem 0 0 0; font-size: 0.9rem;">Click "Submit" to see yield prediction for ${cropName}</p>
    `;
    
    // Insert notice at the top of the form
    const form = document.getElementById('yieldPredictionForm');
    if (form && form.parentElement) {
        form.parentElement.insertBefore(notice, form);
    }
    
    // Add animation
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideDown {
            from {
                opacity: 0;
                transform: translateY(-10px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }
    `;
    if (!document.getElementById('yieldNoticeStyle')) {
        style.id = 'yieldNoticeStyle';
        document.head.appendChild(style);
    }
}

// ===== Navigation =====
function setupNavigation() {
    // Wait a bit to ensure DOM is ready
    setTimeout(() => {
        const navLinks = document.querySelectorAll('.nav-link');
        
        if (navLinks.length === 0) {
            console.warn('No navigation links found. Retrying in 200ms...');
            setTimeout(setupNavigation, 200);
            return;
        }
        
        console.log('Setting up navigation with', navLinks.length, 'links');
        
        navLinks.forEach((link, index) => {
            // Remove existing listeners by cloning
            const newLink = link.cloneNode(true);
            link.parentNode.replaceChild(newLink, link);
            
            newLink.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                
                const page = this.getAttribute('data-page');
                
                if (!page) {
                    console.error('Navigation link missing data-page attribute:', this);
                    return;
                }
                
                console.log('Navigating to:', page);
                showPage(page);
                
                // Reset market price form when navigating to market price page
                if (page === 'market-price') {
                    setTimeout(() => {
                        const form = document.getElementById('marketPriceForm');
                        if (form) {
                            form.reset();
                        }
                        const resultContent = document.getElementById('marketPriceResult');
                        if (resultContent) {
                            resultContent.innerHTML = `
                                <div class="result-placeholder">
                                    <div class="result-icon-large">
                                        <i class="fas fa-rupee-sign"></i>
                                    </div>
                                    <p>Select district and crop, then click "Get Market Price" to see current prices</p>
                                </div>
                            `;
                        }
                    }, 100);
                }
                
                // Auto-populate yield prediction form when navigating to yield prediction page
                if (page === 'yield-prediction') {
                    setTimeout(() => {
                        populateYieldFormFromRecommendation();
                    }, 100);
                }
            });
        });

        // Mobile hamburger menu
        const hamburger = document.querySelector('.hamburger');
        const navMenu = document.querySelector('.nav-menu');
        
        if (hamburger) {
            hamburger.addEventListener('click', function() {
                hamburger.classList.toggle('active');
                navMenu.classList.toggle('active');
            });
        }
        
        console.log('✅ Navigation setup complete. Found', navLinks.length, 'links');
    }, 100);
}

function showPage(pageName) {
    if (!pageName) {
        console.error('showPage called without pageName');
        return;
    }
    
    console.log('Showing page:', pageName);
    
    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    
    // Show the selected page
    const selectedPage = document.getElementById(pageName);
    if (selectedPage) {
        selectedPage.classList.add('active');
        console.log('Page', pageName, 'activated');
    } else {
        console.error('Page not found:', pageName);
    }
    
    // Update navigation active state
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('data-page') === pageName) {
            link.classList.add('active');
        }
    });
    
    // Remove market price widget when navigating away from crop recommendation
    if (pageName !== 'crop-recommendation') {
        const widget = document.getElementById('marketPriceWidget');
        if (widget) {
            widget.remove();
        }
    }
    
    // Update current page
    currentPage = pageName;
    
    // Load page-specific data
    if (pageName === 'dashboard') {
        loadDashboardData();
    } else if (pageName === 'crop-recommendation') {
        // Setup crop recommendation form when navigating to crop recommendation page
        setTimeout(() => {
            setupCropRecommendationForm();
        }, 100);
    } else if (pageName === 'market-price') {
        // Reset market price form when navigating to market price page
        setTimeout(() => {
            const form = document.getElementById('marketPriceForm');
            if (form) {
                form.reset();
            }
            const resultContent = document.getElementById('marketPriceResult');
            if (resultContent) {
                resultContent.innerHTML = `
                    <div class="result-placeholder">
                        <div class="result-icon-large">
                            <i class="fas fa-rupee-sign"></i>
                        </div>
                        <p>Select district and crop, then click "Get Market Price" to see current prices</p>
                    </div>
                `;
            }
        }, 100);
    } else if (pageName === 'yield-prediction') {
        // Setup yield prediction form when navigating to yield prediction page
        setTimeout(() => {
            setupYieldPredictionForm();
            // Also render yield & profitability for top recommended crops if available
            renderTopCropsYieldFromRecommendation();
        }, 100);
        loadRecommendedCropForYield();
    } else if (pageName === 'contact') {
        // Setup contact form when navigating to contact page
        setTimeout(() => {
            setupContactForm();
        }, 100);
    }
}

// ===== Dashboard =====
async function loadDashboardData() {
    // Load recommended crop (use default or last recommendation)
    const lastRecommendation = localStorage.getItem('lastRecommendation');
    if (lastRecommendation) {
        const data = JSON.parse(lastRecommendation);
        updateDashboardCrop(data);
    }

    // Load market prices for dashboard
    try {
        const response = await fetch('/api/market-prices');
        const result = await response.json();
        if (result.success && result.market_prices) {
            updateDashboardMarketPrice(result.market_prices);
        }
    } catch (error) {
        console.error('Error loading market prices:', error);
    }
}

function updateDashboardCrop(data) {
    const cropElement = document.getElementById('dashboardRecommendedCrop');
    if (cropElement && data.predicted_crop) {
        cropElement.textContent = data.predicted_crop;
    }
}

function editProfile() {
    // Backwards-compat: delegate to new modal
    openProfileModal();
}

function updateDashboardMarketPrice(marketPrices) {
    const marketCropName = document.getElementById('marketCropName');
    const marketPriceAmount = document.getElementById('marketPriceAmount');
    
    if (marketPrices) {
        const firstCrop = Object.keys(marketPrices)[0];
        if (firstCrop) {
            const price = marketPrices[firstCrop].price || marketPrices[firstCrop];
            if (marketCropName) {
                marketCropName.textContent = firstCrop;
            }
            if (marketPriceAmount) {
                marketPriceAmount.textContent = Math.round(price);
            }
        }
    }
}

// ===== Crop Recommendation =====
function setupCropRecommendationForm() {
    const cropRecommendationForm = document.getElementById('cropRecommendationForm');
    if (!cropRecommendationForm) {
        console.warn('Crop recommendation form not found');
        return;
    }
    
    // Check if listener already exists
    if (cropRecommendationForm.dataset.listenerAttached === 'true') {
        console.log('Crop recommendation form listener already attached');
        return;
    }
    
    cropRecommendationForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        e.stopPropagation();
        
        console.log('Crop recommendation form submitted');
        
        if (typeof showLoading === 'function') {
            showLoading();
        }
        
        try {
            const formData = {
                district: document.getElementById('district').value,
                ph: parseFloat(document.getElementById('ph').value),
                nitrogen: parseFloat(document.getElementById('nitrogen').value),
                phosphorus: parseFloat(document.getElementById('phosphorus').value),
                potassium: parseFloat(document.getElementById('potassium').value),
                rainfall: parseFloat(document.getElementById('rainfall').value),
                temperature: parseFloat(document.getElementById('temperature').value),
                humidity: parseFloat(document.getElementById('humidity').value),
                organicCarbon: parseFloat(document.getElementById('organicCarbon').value)
            };

            console.log('Sending form data:', formData);

            const response = await fetch('/api/crop-recommendation', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });

            const result = await response.json();
            console.log('Response received:', result);
            
            if (result.success) {
                displayCropRecommendation(result);
                // Store recommended crop for market price page
                localStorage.setItem('lastRecommendation', JSON.stringify(result));
                localStorage.setItem('recommendedCrop', result.predicted_crop);
                updateDashboardCrop(result);
                // Pre-render yield & profitability cards for top recommended crops
                renderTopCropsYieldFromRecommendation();
            } else {
                showError('Error: ' + (result.error || 'Failed to get recommendation'));
            }
        } catch (error) {
            console.error('Error:', error);
            showError('Error getting recommendation. Please try again.');
        } finally {
            if (typeof hideLoading === 'function') {
                hideLoading();
            }
        }
    });
    
    // Mark listener as attached
    cropRecommendationForm.dataset.listenerAttached = 'true';
    console.log('✅ Crop recommendation form listener attached');
}

// Auto-fetch weather when district is selected
const districtInput = document.getElementById('district');
if (districtInput) {
districtInput.addEventListener('change', async function() {
    const district = this.value;
    if (district) {
        await fetchWeatherData(district);
    } else {
        document.getElementById('weatherDisplay').style.display = 'none';
    }
});
}

async function fetchWeatherData(district) {
    try {
        const response = await fetch(`/api/weather?district=${encodeURIComponent(district)}`);
        const result = await response.json();
        
        if (result.success && result.weather) {
            displayWeatherData(result.weather);
            // Auto-fill form fields
            document.getElementById('temperature').value = Math.round(result.weather.temperature);
            document.getElementById('humidity').value = result.weather.humidity;
            document.getElementById('rainfall').value = Math.round(result.weather.rainfall || 0);
        }
    } catch (error) {
        console.error('Error fetching weather:', error);
    }
}

function displayWeatherData(weather) {
    const weatherDisplay = document.getElementById('weatherDisplay');
    const weatherInfo = document.getElementById('weatherInfo');
    
    weatherInfo.innerHTML = `
        <div>
            <strong>Temperature:</strong> ${Math.round(weather.temperature)}°C<br>
            <strong>Humidity:</strong> ${weather.humidity}%<br>
            <strong>Rainfall:</strong> ${Math.round(weather.rainfall || 0)} mm<br>
            <strong>Condition:</strong> ${weather.description}
        </div>
    `;
    weatherDisplay.style.display = 'flex';
}

// Crop Recommendation result: show ONLY top 3 crops (no yield/price/revenue blocks here)
function displayCropRecommendation(result) {
    const resultContent = document.getElementById('cropResultContent');
    if (!resultContent) return;

    // Build list of top crops (fallback to single crop if needed)
    const topRecs = Array.isArray(result.top_recommendations) && result.top_recommendations.length > 0
        ? result.top_recommendations
        : [{ crop: result.predicted_crop, confidence: result.confidence }];

    const cardsHtml = topRecs.slice(0, 3).map((rec, index) => {
        const emoji = getCropEmoji(rec.crop);
        const suitability = rec.confidence != null ? rec.confidence.toFixed(2) : 'N/A';
        const soil = result.crop_info?.optimal_conditions || 'Suitable soil conditions for this crop.';
        const yieldRange = result.crop_info?.expected_yield_range || 'Yield will be detailed in Yield Prediction.';

        return `
            <div class="prediction-card">
                <div class="prediction-card-title">
                    <span class="prediction-rank">#${index + 1}</span>
                    <span class="prediction-crop-name">${rec.crop}</span>
                </div>
                <div class="prediction-card-body">
                    <div class="prediction-crop-icon">${emoji}</div>
                    <div class="prediction-metrics">
                        <div class="prediction-metric">
                            <span class="prediction-label">Suitability</span>
                            <span class="prediction-value">${suitability}%</span>
                        </div>
                        <div class="prediction-metric">
                            <span class="prediction-label">Expected Yield</span>
                            <span class="prediction-value">${yieldRange}</span>
                        </div>
                    </div>
                    <div class="prediction-soil">${soil}</div>
                </div>
            </div>
        `;
    }).join('');

    resultContent.innerHTML = `
        <div>
            <div class="result-header" style="margin-bottom: 1.5rem;">
                <h3>Top Recommended Crops</h3>
                <p style="color: var(--text-light); font-size: 0.9rem; margin-top: 0.5rem;">
                    Based on your soil nutrients, pH, temperature, humidity and rainfall.
                </p>
            </div>
            <div class="three-cards-section">
                ${cardsHtml}
            </div>
        </div>
    `;

    // Save full recommendation (already done in caller) for use on Yield page
}

function displayMarketPriceWidget(result) {
    // Remove existing widget if any
    const existingWidget = document.getElementById('marketPriceWidget');
    if (existingWidget) {
        existingWidget.remove();
    }
    
    // Only show if market price is available
    if (result.profitability && result.profitability.market_price_per_kg) {
        const marketPrice = result.profitability.market_price_per_kg;
        const marketPriceMin = result.profitability.min_price;
        const marketPriceMax = result.profitability.max_price;
        
        // Create widget
        const widget = document.createElement('div');
        widget.id = 'marketPriceWidget';
        widget.className = 'market-price-widget active';
        
        widget.innerHTML = `
            <div class="market-price-widget-header">
                <div class="market-price-widget-title">
                    <i class="fas fa-rupee-sign"></i>
                    Market Price
                </div>
                <button onclick="closeMarketPriceWidget()" class="market-price-widget-close-btn">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="market-price-widget-content">
                <div class="market-price-widget-crop">
                    <i class="fas fa-seedling" style="color: var(--primary-green);"></i> ${result.predicted_crop}
                </div>
                <div class="market-price-widget-value">
                    ₹${parseFloat(marketPrice).toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                </div>
                <div class="market-price-widget-unit">
                    per kg
                </div>
            </div>
            ${marketPriceMin && marketPriceMax ? `
                <div class="market-price-widget-details">
                    <div class="market-price-widget-detail-item">
                        <div class="market-price-widget-detail-label">Min</div>
                        <div class="market-price-widget-detail-value">₹${marketPriceMin.toLocaleString('en-IN', {minimumFractionDigits: 0, maximumFractionDigits: 0})}</div>
                    </div>
                    <div class="market-price-widget-detail-item">
                        <div class="market-price-widget-detail-label">Max</div>
                        <div class="market-price-widget-detail-value">₹${marketPriceMax.toLocaleString('en-IN', {minimumFractionDigits: 0, maximumFractionDigits: 0})}</div>
                    </div>
                </div>
            ` : ''}
            <div class="market-price-widget-location">
                <i class="fas fa-map-marker-alt" style="color: var(--primary-green);"></i> Bangalore, Karnataka
            </div>
        `;
        
        document.body.appendChild(widget);
    }
}

function closeMarketPriceWidget() {
    const widget = document.getElementById('marketPriceWidget');
    if (widget) {
        widget.classList.remove('active');
        setTimeout(() => widget.remove(), 500);
    }
}

// ===== Yield Prediction =====
function setupYieldPredictionForm() {
    const yieldPredictionForm = document.getElementById('yieldPredictionForm');
    if (!yieldPredictionForm) {
        console.warn('Yield prediction form not found');
        return;
    }
    
    // Check if listener already exists
    if (yieldPredictionForm.dataset.listenerAttached === 'true') {
        console.log('Yield prediction form listener already attached');
        return;
    }
    
    yieldPredictionForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        e.stopPropagation();
        
        console.log('Yield prediction form submitted');
        
        if (typeof showLoading === 'function') {
            showLoading();
        }
        
        try {
            const formData = {
                crop: document.getElementById('yieldCrop').value,
                district: document.getElementById('yieldDistrict').value,
                ph: parseFloat(document.getElementById('yieldPh').value),
                nitrogen: parseFloat(document.getElementById('yieldN').value),
                phosphorus: parseFloat(document.getElementById('yieldP').value),
                potassium: parseFloat(document.getElementById('yieldK').value),
                rainfall: parseFloat(document.getElementById('yieldRainfall').value),
                temperature: parseFloat(document.getElementById('yieldTemperature').value),
                humidity: parseFloat(document.getElementById('yieldHumidity').value),
                organicCarbon: parseFloat(document.getElementById('yieldOrganicCarbon').value)
            };

            console.log('Sending yield prediction form data:', formData);

            const response = await fetch('/api/yield-prediction', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });

            const result = await response.json();
            console.log('Yield prediction response received:', result);
            
            if (result.success) {
                displayYieldPrediction(result);
            } else {
                showError('Error: ' + (result.error || 'Failed to predict yield'));
            }
        } catch (error) {
            console.error('Error:', error);
            showError('Error predicting yield. Please try again.');
        } finally {
            if (typeof hideLoading === 'function') {
                hideLoading();
            }
        }
    });
    
    // Mark listener as attached
    yieldPredictionForm.dataset.listenerAttached = 'true';
    console.log('✅ Yield prediction form listener attached');
}

function displayYieldPrediction(result) {
    const resultContent = document.getElementById('yieldResultContent');
    
    // Convert kg/acre to q/ha (1 quintal = 100 kg, 1 hectare ≈ 2.47 acres)
    const yieldQha = (result.predicted_yield / 2.47 / 100).toFixed(1);
    
    // Get crop name from form
    const cropName = document.getElementById('yieldCrop')?.value || result.crop || 'Crop';
    const recommendedCrop = localStorage.getItem('recommendedCrop');
    
    // Show notice if this is for recommended crop
    let cropNotice = '';
    if (recommendedCrop && cropName === recommendedCrop) {
        cropNotice = `
            <div style="background: rgba(0, 255, 136, 0.1); padding: 0.75rem; border-radius: 8px; margin-bottom: 1.5rem; border-left: 3px solid var(--primary-green); text-align: center;">
                <p style="color: var(--text-light); margin: 0; font-size: 0.9rem;">
                    <i class="fas fa-check-circle" style="color: var(--primary-green);"></i>
                    Yield prediction for your <strong style="color: var(--primary-green);">Recommended Crop: ${cropName}</strong>
                </p>
            </div>
        `;
    }
    
    resultContent.innerHTML = `
        ${cropNotice}
        <div class="yield-placeholder">
            <div class="yield-graphic">
                <div class="crop-field-graphic">
                    <div class="crop-row">
                        <i class="fas fa-seedling"></i>
                        <i class="fas fa-seedling"></i>
                        <i class="fas fa-seedling"></i>
                        <i class="fas fa-seedling"></i>
                    </div>
                    <div class="crop-row">
                        <i class="fas fa-seedling"></i>
                        <i class="fas fa-seedling"></i>
                        <i class="fas fa-seedling"></i>
                        <i class="fas fa-seedling"></i>
                    </div>
                    <div class="crop-row">
                        <i class="fas fa-seedling"></i>
                        <i class="fas fa-seedling"></i>
                        <i class="fas fa-seedling"></i>
                        <i class="fas fa-seedling"></i>
                    </div>
                </div>
                <div class="graphic-frame"></div>
            </div>
            <div class="yield-label-text">Predicted yield</div>
            <div class="yield-value-display">${yieldQha} q/ha</div>
            ${recommendedCrop && cropName === recommendedCrop ? `
                <div style="margin-top: 1rem; color: var(--text-light); font-size: 0.9rem;">
                    <i class="fas fa-seedling" style="color: var(--primary-green);"></i> ${cropName}
                </div>
            ` : ''}
        </div>
    `;
    
    // Update dashboard yield
    const yieldElement = document.getElementById('dashboardYield');
    if (yieldElement) {
        yieldElement.textContent = `${yieldQha} q/ha`;
    }
}

// Render yield + market price + revenue for top 3 recommended crops on Yield Prediction page
function renderTopCropsYieldFromRecommendation() {
    const resultContent = document.getElementById('yieldResultContent');
    if (!resultContent) return;

    const lastRecommendationStr = localStorage.getItem('lastRecommendation');
    if (!lastRecommendationStr) return;

    let data;
    try {
        data = JSON.parse(lastRecommendationStr);
    } catch (e) {
        console.error('Failed to parse lastRecommendation:', e);
        return;
    }

    const details = Array.isArray(data.top_crops_detail) && data.top_crops_detail.length > 0
        ? data.top_crops_detail.slice(0, 3)
        : [];

    if (details.length === 0) return;

    const cardsHtml = details.map((item, index) => {
        const cropName = item.crop;
        const emoji = getCropEmoji(cropName);
        const suitability = item.confidence != null ? item.confidence.toFixed(2) : 'N/A';
        const yieldKgAcre = item.predicted_yield || 0;
        const yieldQha = yieldKgAcre ? (yieldKgAcre / 2.47 / 100).toFixed(1) : 'N/A';

        const prof = item.profitability || {};
        const priceDisplay = prof.market_price_inr
            || (prof.market_price_per_kg != null
                ? `₹${prof.market_price_per_kg.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} / kg`
                : 'N/A');
        const revenueDisplay = prof.estimated_revenue_inr
            || (prof.estimated_revenue != null
                ? `₹${prof.estimated_revenue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
                : 'N/A');

        return `
            <div class="prediction-card">
                <div class="prediction-card-title">
                    <span class="prediction-rank">#${index + 1}</span>
                    <span class="prediction-crop-name">${cropName}</span>
                </div>
                <div class="prediction-card-body">
                    <div class="prediction-crop-icon">${emoji}</div>
                    <div class="prediction-metrics">
                        <div class="prediction-metric">
                            <span class="prediction-label">Suitability</span>
                            <span class="prediction-value">${suitability}%</span>
                        </div>
                        <div class="prediction-metric">
                            <span class="prediction-label">Predicted Yield</span>
                            <span class="prediction-value">${yieldQha} q/ha</span>
                        </div>
                        <div class="prediction-metric">
                            <span class="prediction-label">Market Price</span>
                            <span class="prediction-value">${priceDisplay}</span>
                        </div>
                        <div class="prediction-metric">
                            <span class="prediction-label">Estimated Revenue</span>
                            <span class="prediction-value">${revenueDisplay}</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    resultContent.innerHTML = `
        <div>
            <div class="result-header" style="margin-bottom: 1.5rem;">
                <h3>Yield & Profitability for Top Recommended Crops</h3>
                <p style="color: var(--text-light); font-size: 0.9rem; margin-top: 0.5rem;">
                    These estimates are based on your last crop recommendation inputs.
                </p>
            </div>
            <div class="three-cards-section">
                ${cardsHtml}
            </div>
        </div>
    `;
}

// ===== Market Prices =====
async function loadMarketPrices() {
    // This function is kept for backward compatibility
    // New form-based market price lookup is handled by marketPriceForm
}

// Market Price Form Handler
function setupMarketPriceForm() {
    const marketPriceForm = document.getElementById('marketPriceForm');
    if (!marketPriceForm) {
        console.warn('Market price form not found');
        return;
    }
    
    // Check if listener already exists
    if (marketPriceForm.dataset.listenerAttached === 'true') {
        console.log('Market price form listener already attached');
        return;
    }
    
    marketPriceForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        e.stopPropagation();
        
        console.log('Market price form submitted');
        
        const district = document.getElementById('marketDistrict').value;
        const crop = document.getElementById('marketCrop').value;
        
        if (!district || !crop) {
            alert('Please select both district and crop');
            return;
        }
        
        if (typeof showLoading === 'function') {
            showLoading();
        }
        
        try {
            const response = await fetch('/api/market-prices', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ district, crop })
            });
            
            const result = await response.json();
            
            if (result.success && result.market_prices) {
                displayMarketPriceResult(result, district, crop);
            } else {
                displayMarketPriceError(result.error || 'Failed to fetch market prices');
            }
        } catch (error) {
            console.error('Error fetching market prices:', error);
            displayMarketPriceError('Network error. Please try again.');
        } finally {
            if (typeof hideLoading === 'function') {
                hideLoading();
            }
        }
    });
    
    // Mark listener as attached
    marketPriceForm.dataset.listenerAttached = 'true';
    console.log('✅ Market price form listener attached');
}

function displayMarketPriceResult(result, district, crop) {
    const resultContent = document.getElementById('marketPriceResult');
    if (!resultContent) return;
    
    const marketPrices = result.market_prices;
    const cropName = Object.keys(marketPrices)[0] || crop;
    const priceData = marketPrices[cropName] || marketPrices[Object.keys(marketPrices)[0]];
    
    if (!priceData) {
        displayMarketPriceError('Price data not available for selected crop');
        return;
    }
    
    const price = priceData.price || priceData;
    const minPrice = priceData.min_price || (price * 0.9);
    const maxPrice = priceData.max_price || (price * 1.1);
    
    resultContent.innerHTML = `
        <div>
            <!-- Market Price Card -->
            <div class="ai-prediction-card">
                <div class="ai-prediction-icon">
                    <i class="fas fa-rupee-sign"></i>
                </div>
                <div class="ai-prediction-crop-name">${cropName}</div>
                <div class="ai-prediction-info">
                    <div class="ai-prediction-item">
                        <span class="ai-prediction-label">District</span>
                        <span class="ai-prediction-value">${district}</span>
                    </div>
                    <div class="ai-prediction-item">
                        <span class="ai-prediction-label">Market</span>
                        <span class="ai-prediction-value">${district} Market</span>
                    </div>
                </div>
            </div>
            
            <!-- Price Information -->
            <div class="three-cards-section">
                <!-- Current Price Card -->
                <div class="prediction-card market-card">
                    <div class="prediction-card-title">
                        <i class="fas fa-rupee-sign"></i> Current Price
                    </div>
                    <div class="prediction-card-value">₹${parseFloat(price).toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</div>
                    <div class="prediction-card-subtext">per kg</div>
                </div>
                
                <!-- Min Price Card -->
                <div class="prediction-card yield-card">
                    <div class="prediction-card-title">Minimum Price</div>
                    <div class="prediction-card-value">₹${parseFloat(minPrice).toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</div>
                    <div class="prediction-card-subtext">per kg</div>
                </div>
                
                <!-- Max Price Card -->
                <div class="prediction-card revenue-card highlighted">
                    <div class="prediction-card-title">Maximum Price</div>
                    <div class="prediction-card-value">₹${parseFloat(maxPrice).toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</div>
                    <div class="prediction-card-subtext">per kg</div>
                </div>
            </div>
            
            <!-- Price Range Info -->
            <div style="margin-top: 2rem; padding: 1.5rem; background: rgba(0, 255, 136, 0.05); border-radius: 16px; border: 1px solid var(--border-green); text-align: center;">
                <div style="color: var(--text-light); font-size: 0.9rem; margin-bottom: 0.5rem;">
                    <i class="fas fa-info-circle" style="color: var(--primary-green);"></i> Price Range
                </div>
                <div style="font-size: 1.5rem; font-weight: bold; color: var(--primary-green);">
                    ₹${parseFloat(minPrice).toLocaleString('en-IN', {minimumFractionDigits: 0, maximumFractionDigits: 0})} – ₹${parseFloat(maxPrice).toLocaleString('en-IN', {minimumFractionDigits: 0, maximumFractionDigits: 0})} per kg
                </div>
                <div style="color: var(--text-light); font-size: 0.85rem; margin-top: 0.5rem;">
                    Market: ${district}, Karnataka
                </div>
            </div>
        </div>
    `;
}

function displayMarketPriceError(errorMessage) {
    const resultContent = document.getElementById('marketPriceResult');
    if (!resultContent) return;
    
    resultContent.innerHTML = `
        <div class="result-placeholder">
            <div class="result-icon-large" style="color: #ff4444;">
                <i class="fas fa-exclamation-triangle"></i>
            </div>
            <p style="color: var(--text-light);">${errorMessage}</p>
            <p style="color: var(--text-light); font-size: 0.9rem; margin-top: 0.5rem;">Please try again or select different parameters.</p>
        </div>
    `;
}

// Market price form initialization is handled by initializeApp() and showPage()
// Removed duplicate initialization to prevent infinite recursion

function displayMarketPricesForRecommendedCrop(marketPrices, recommendedCrop, lastRecommendation) {
    const marketCards = document.getElementById('marketPriceCards');
    if (!marketCards) return;
    
    marketCards.innerHTML = '';
    
    // Find the recommended crop in market prices (case-insensitive matching)
    let cropPrice = null;
    let cropName = null;
    
    // Try exact match first
    if (marketPrices[recommendedCrop]) {
        cropName = recommendedCrop;
        cropPrice = marketPrices[recommendedCrop];
    } else {
        // Try case-insensitive match
        const cropLower = recommendedCrop.toLowerCase();
        for (const crop in marketPrices) {
            if (crop.toLowerCase() === cropLower || crop.toLowerCase().includes(cropLower) || cropLower.includes(crop.toLowerCase())) {
                cropName = crop;
                cropPrice = marketPrices[crop];
                break;
            }
        }
    }
    
    // If still not found, try to get from last recommendation
    if (!cropPrice && lastRecommendation) {
        try {
            const recommendation = JSON.parse(lastRecommendation);
            if (recommendation.profitability && recommendation.profitability.market_price_per_kg) {
                cropName = recommendedCrop;
                cropPrice = { price: recommendation.profitability.market_price_per_kg };
            }
        } catch (e) {
            console.error('Error parsing last recommendation:', e);
        }
    }
    
    if (cropPrice) {
        const price = cropPrice.price || cropPrice;
        const priceData = typeof cropPrice === 'object' ? cropPrice : { price: cropPrice };
        
        // Get additional info from last recommendation if available
        let yieldInfo = '';
        let revenueInfo = '';
        if (lastRecommendation) {
            try {
                const rec = JSON.parse(lastRecommendation);
                if (rec.predicted_yield) {
                    yieldInfo = `<div class="market-yield"><i class="fas fa-seedling"></i> Predicted Yield: ${rec.predicted_yield.toLocaleString('en-IN')} kg/acre</div>`;
                }
                if (rec.profitability && rec.profitability.estimated_revenue) {
                    revenueInfo = `<div class="market-revenue"><i class="fas fa-calculator"></i> Estimated Revenue: ₹${rec.profitability.estimated_revenue.toLocaleString('en-IN')}</div>`;
                }
            } catch (e) {
                console.error('Error parsing recommendation:', e);
            }
        }
        
        const card = document.createElement('div');
        card.className = 'market-price-card';
        card.style.cssText = 'max-width: 500px; margin: 0 auto; text-align: center;';
        card.innerHTML = `
            <div style="background: rgba(0, 255, 136, 0.1); padding: 1rem; border-radius: 8px; margin-bottom: 1rem; border-left: 4px solid var(--primary-green);">
                <p style="color: var(--text-light); margin: 0; font-size: 0.9rem;">
                    <i class="fas fa-info-circle"></i> Market price for your <strong style="color: var(--primary-green);">Recommended Crop</strong>
                </p>
            </div>
            <div style="font-size: 1.2rem; color: var(--primary-green); margin-bottom: 0.5rem; font-weight: 600;">
                <i class="fas fa-seedling"></i> ${cropName.toUpperCase()}
            </div>
            <div class="price" style="font-size: 2.5rem; font-weight: bold; color: var(--primary-green); margin: 1rem 0;">
                ₹ ${parseFloat(price).toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}
            </div>
            <div style="font-size: 1rem; color: var(--text-light); margin-bottom: 1rem;">per kg</div>
            <div class="market-location" style="margin-bottom: 1rem;">
                <i class="fas fa-map-marker-alt"></i> Market: Bangalore, Karnataka
            </div>
            ${yieldInfo}
            ${revenueInfo}
            ${priceData.min_price && priceData.max_price ? `
                <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--border-green);">
                    <div style="display: flex; justify-content: space-around; font-size: 0.9rem;">
                        <div>
                            <div style="color: var(--text-light);">Min Price</div>
                            <div style="color: var(--primary-green);">₹${priceData.min_price.toLocaleString('en-IN')}</div>
                        </div>
                        <div>
                            <div style="color: var(--text-light);">Max Price</div>
                            <div style="color: var(--primary-green);">₹${priceData.max_price.toLocaleString('en-IN')}</div>
                        </div>
                    </div>
                </div>
            ` : ''}
        `;
        marketCards.appendChild(card);
    } else {
        // If crop not found, show message
        marketCards.innerHTML = `
            <div style="text-align: center; padding: 2rem; color: var(--text-light);">
                <i class="fas fa-exclamation-triangle" style="font-size: 3rem; color: var(--primary-green); margin-bottom: 1rem;"></i>
                <h3 style="color: var(--primary-green); margin-bottom: 1rem;">Market Price Not Available</h3>
                <p>Market price for <strong>${recommendedCrop}</strong> is currently not available.</p>
                <p style="margin-top: 1rem; font-size: 0.9rem;">Please get a crop recommendation first to see the market price.</p>
            </div>
        `;
    }
}

function displayMarketPrices(marketPrices) {
    const marketCards = document.getElementById('marketPriceCards');
    if (!marketCards) return;
    
    marketCards.innerHTML = '';
    
    const crops = Object.keys(marketPrices).slice(0, 8); // Show first 8 crops
    
    crops.forEach(crop => {
        const priceData = marketPrices[crop];
        const price = priceData.price || priceData;
        
        const card = document.createElement('div');
        card.className = 'market-price-card';
        card.innerHTML = `
            <h4>${crop.toUpperCase()}</h4>
            <div class="price">₹ ${price.toFixed(2)}</div>
            <div class="market-location">Market: Bangalore</div>
        `;
        marketCards.appendChild(card);
    });
}

// ===== User Management =====
function editProfile() {
    // Open profile edit modal or redirect to profile page
    const userName = localStorage.getItem('userName') || 'Pavitra';
    const userEmail = localStorage.getItem('userEmail') || '';
    
    const newName = prompt('Enter your name:', userName);
    if (newName && newName.trim()) {
        localStorage.setItem('userName', newName.trim());
        updateUserName(newName.trim());
        alert('Profile updated successfully!');
    }
}

// ===== AI Chatbot =====

async function logout() {
    if (confirm('Are you sure you want to logout?')) {
        try {
            // Call logout API
            await fetch('/api/auth/logout', {
                method: 'POST',
                credentials: 'include'
            });
        } catch (error) {
            console.error('Logout error:', error);
        }
        
        // Clear local storage
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('userEmail');
        localStorage.removeItem('userName');
        
        // Redirect to login
        window.location.href = '/login';
    }
}

function openAIChat() {
    const chatModal = document.getElementById('aiChatModal');
    if (chatModal) {
        chatModal.classList.add('active');
    }
}

function closeAIChat() {
    const chatModal = document.getElementById('aiChatModal');
    if (chatModal) {
        chatModal.classList.remove('active');
    }
}

function sendChatMessage() {
    const chatInput = document.getElementById('chatInput');
    const chatMessages = document.getElementById('chatMessages');
    
    if (!chatInput.value.trim()) return;
    
    // Add user message
    const userMessage = document.createElement('div');
    userMessage.className = 'chat-message user-message';
    userMessage.innerHTML = `
        <div class="message-avatar">
            <i class="fas fa-user"></i>
        </div>
        <div class="message-content">
            <p>${chatInput.value}</p>
        </div>
    `;
    chatMessages.appendChild(userMessage);
    
    const userQuestion = chatInput.value;
    chatInput.value = '';
    
    // Simulate AI response
    setTimeout(() => {
        const botResponse = generateAIResponse(userQuestion);
        const botMessage = document.createElement('div');
        botMessage.className = 'chat-message bot-message';
        botMessage.innerHTML = `
            <div class="message-avatar">
                <i class="fas fa-robot"></i>
            </div>
            <div class="message-content">
                <p>${botResponse}</p>
            </div>
        `;
        chatMessages.appendChild(botMessage);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }, 1000);
}

function generateAIResponse(question) {
    const lowerQuestion = question.toLowerCase();
    
    if (lowerQuestion.includes('crop') || lowerQuestion.includes('recommend')) {
        return "Based on your soil conditions and weather data, I recommend checking the Crop Recommendation page. The AI model analyzes NPK levels, pH, temperature, humidity, and rainfall to suggest the best crop for your farm.";
    } else if (lowerQuestion.includes('yield') || lowerQuestion.includes('production')) {
        return "You can predict crop yield using our AI model on the Yield Prediction page. It considers crop type, soil nutrients, and weather conditions to estimate production.";
    } else if (lowerQuestion.includes('price') || lowerQuestion.includes('market')) {
        return "Current market prices are available on the Market Price page. Prices are updated in real-time from AgMarkNet API to help you make informed decisions.";
    } else if (lowerQuestion.includes('weather') || lowerQuestion.includes('rain')) {
        return "Real-time weather data is integrated from OpenWeatherMap API. When you select your district, the system automatically fetches current temperature, humidity, and rainfall data.";
    } else if (lowerQuestion.includes('profit') || lowerQuestion.includes('revenue')) {
        return "Our profitability analysis combines predicted yield with current market prices to estimate potential revenue. This helps you choose the most profitable crop for your farm.";
    } else {
        return "I'm here to help with crop recommendations, yield predictions, market prices, and weather data. Feel free to ask me anything about farming or using SmartCrop!";
    }
}

// Allow Enter key to send message
document.getElementById('chatInput')?.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        sendChatMessage();
    }
});

// ===== Contact Form =====
function setupContactForm() {
    const contactForm = document.getElementById('contactForm');
    if (!contactForm) {
        return;
    }
    
    // Check if listener already exists
    if (contactForm.dataset.listenerAttached === 'true') {
        return;
    }
    
    contactForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        e.stopPropagation();
        
        console.log('Contact form submitted');
        
        const contactData = {
            name: document.getElementById('contactName').value,
            email: document.getElementById('contactEmail').value,
            subject: document.getElementById('contactSubject').value,
            message: document.getElementById('contactMessage').value,
            priority: document.getElementById('contactPriority').value
        };
        
        if (typeof showLoading === 'function') {
            showLoading();
        }
        
        try {
            // Use the feedback API endpoint for contact form submissions
            const response = await fetch('/api/feedback', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name: contactData.name,
                    email: contactData.email,
                    subject: contactData.subject,
                    message: contactData.message,
                    rating: 5 // Default rating for contact form
                })
            });
            
            const result = await response.json();
            
            if (result.success) {
                alert('Thank you for contacting us! We\'ll get back to you soon.');
                contactForm.reset();
            } else {
                alert('Error sending message. Please try again or contact us directly.');
            }
        } catch (error) {
            console.error('Error:', error);
            alert('Error sending message. Please try again or contact us directly.');
        } finally {
            if (typeof hideLoading === 'function') {
                hideLoading();
            }
        }
    });
    
    // Mark listener as attached
    contactForm.dataset.listenerAttached = 'true';
    console.log('✅ Contact form listener attached');
}

// ===== Contact Form =====
function setupContactForm() {
    const contactForm = document.getElementById('contactForm');
    if (!contactForm) {
        return;
    }
    
    // Check if listener already exists
    if (contactForm.dataset.listenerAttached === 'true') {
        return;
    }
    
    contactForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        e.stopPropagation();
        
        console.log('Contact form submitted');
        
        const contactData = {
            name: document.getElementById('contactName').value,
            email: document.getElementById('contactEmail').value,
            subject: document.getElementById('contactSubject').value,
            message: document.getElementById('contactMessage').value,
            priority: document.getElementById('contactPriority').value
        };
        
        if (typeof showLoading === 'function') {
            showLoading();
        }
        
        try {
            // Use the feedback API endpoint for contact form submissions
            const response = await fetch('/api/feedback', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name: contactData.name,
                    email: contactData.email,
                    subject: contactData.subject,
                    message: contactData.message,
                    rating: 5 // Default rating for contact form
                })
            });
            
            const result = await response.json();
            
            if (result.success) {
                alert('Thank you for contacting us! We\'ll get back to you soon.');
                contactForm.reset();
            } else {
                alert('Error sending message. Please try again or contact us directly.');
            }
        } catch (error) {
            console.error('Error:', error);
            alert('Error sending message. Please try again or contact us directly.');
        } finally {
            if (typeof hideLoading === 'function') {
                hideLoading();
            }
        }
    });
    
    // Mark listener as attached
    contactForm.dataset.listenerAttached = 'true';
    console.log('✅ Contact form listener attached');
}

// ===== Feedback Form =====
const feedbackForm = document.getElementById('feedbackForm');
if (feedbackForm) {
    feedbackForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const feedbackData = {
            name: document.getElementById('feedbackName').value,
            email: document.getElementById('feedbackEmail').value,
            subject: document.getElementById('feedbackSubject').value,
            message: document.getElementById('feedbackMessage').value,
            rating: document.getElementById('feedbackRating').value
        };
        
        if (typeof showLoading === 'function') {
            showLoading();
        }
        
        try {
            const response = await fetch('/api/feedback', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(feedbackData)
            });
            
            const result = await response.json();
            
            if (result.success) {
                alert('Thank you for your feedback! We appreciate your input.');
                feedbackForm.reset();
            } else {
                alert('Error submitting feedback. Please try again.');
            }
        } catch (error) {
            console.error('Error:', error);
            alert('Error submitting feedback. Please try again.');
        } finally {
            if (typeof hideLoading === 'function') {
                hideLoading();
            }
        }
    });
}

// ===== Helper Functions =====
function getCropEmoji(cropName) {
    const cropEmojis = {
        'Paddy': '🌾',
        'Maize': '🌽',
        'Sugarcane': '🎋',
        'Groundnut': '🥜',
        'Soybean': '🫘',
        'Ragi': '🌾',
        'Cotton': '🌿',
        'Millet': '🌾',
        'Millets': '🌾'
    };
    return cropEmojis[cropName] || '🌱';
}

function showLoading() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.classList.add('active');
    }
}

function hideLoading() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.classList.remove('active');
    }
}

function showError(message) {
    alert(message); // You can replace this with a better notification system
}

// ===== Setup Event Listeners =====
function setupEventListeners() {
    // Close mobile menu when clicking outside
    document.addEventListener('click', function(e) {
        const navMenu = document.querySelector('.nav-menu');
        const hamburger = document.querySelector('.hamburger');
        
        if (!e.target.closest('.nav-menu') && !e.target.closest('.hamburger')) {
            navMenu.classList.remove('active');
            hamburger.classList.remove('active');
        }
    });
}

// Call setupEventListeners when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupEventListeners);
} else {
    setupEventListeners();
}
