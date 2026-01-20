// SmartCrop Karnataka - JavaScript Functionality

// Global Variables
let currentPage = 'dashboard';
let yieldChart = null;

// Sample data for demonstration
const sampleData = {
    districts: [
        { name: 'Bangalore Urban', yield: 2500, crops: ['Paddy', 'Maize', 'Sugarcane'] },
        { name: 'Mysuru', yield: 2200, crops: ['Paddy', 'Ragi', 'Sugarcane'] },
        { name: 'Tumakuru', yield: 1800, crops: ['Groundnut', 'Ragi', 'Maize'] },
        { name: 'Mandya', yield: 2100, crops: ['Sugarcane', 'Paddy', 'Ragi'] },
        { name: 'Hassan', yield: 1900, crops: ['Ragi', 'Paddy', 'Coffee'] },
        { name: 'Shivamogga', yield: 2300, crops: ['Paddy', 'Sugarcane', 'Ragi'] },
        { name: 'Davanagere', yield: 1700, crops: ['Groundnut', 'Ragi', 'Maize'] },
        { name: 'Chitradurga', yield: 1600, crops: ['Ragi', 'Groundnut', 'Maize'] },
        { name: 'Ballari', yield: 1400, crops: ['Groundnut', 'Cotton', 'Maize'] },
        { name: 'Kolar', yield: 2000, crops: ['Ragi', 'Paddy', 'Groundnut'] }
    ],
    crops: [
        { name: 'Paddy', percentage: 25 },
        { name: 'Ragi', percentage: 20 },
        { name: 'Sugarcane', percentage: 15 },
        { name: 'Groundnut', percentage: 12 },
        { name: 'Maize', percentage: 10 },
        { name: 'Cotton', percentage: 8 },
        { name: 'Others', percentage: 10 }
    ],
    soilNutrients: {
        nitrogen: { min: 20, max: 150, avg: 85 },
        phosphorus: { min: 15, max: 80, avg: 45 },
        potassium: { min: 20, max: 120, avg: 70 }
    }
};

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    initializeCharts();
});

// Initialize Application
function initializeApp() {
    // Set initial page
    showPage('dashboard');
    
    // Add loading states to forms
    setupFormValidation();
    
    // Initialize tooltips if Bootstrap is available
    if (typeof bootstrap !== 'undefined') {
        var tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
        var tooltipList = tooltipTriggerList.map(function (tooltipTriggerEl) {
            return new bootstrap.Tooltip(tooltipTriggerEl);
        });
    }
}

// Setup Event Listeners
function setupEventListeners() {
    // Navigation
    document.querySelectorAll('[data-page]').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const page = this.getAttribute('data-page');
            showPage(page);
        });
    });

    // Form submissions
    const cropForm = document.getElementById('cropRecommendationForm');
    const yieldForm = document.getElementById('yieldPredictionForm');
    const feedbackForm = document.getElementById('feedbackForm');
    
    if (cropForm) {
        cropForm.addEventListener('submit', handleCropRecommendation);
    }
    if (yieldForm) {
        yieldForm.addEventListener('submit', handleYieldPrediction);
    }
    if (feedbackForm) {
        feedbackForm.addEventListener('submit', handleFeedbackSubmission);
    }

    // Action cards navigation
    document.querySelectorAll('.action-card').forEach(card => {
        card.addEventListener('click', function() {
            const page = this.getAttribute('data-page');
            if (page) {
                showPage(page);
            }
        });
    });
}

// Page Navigation
function showPage(pageName) {
    console.log('Switching to page:', pageName);
    
    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });

    // Show selected page
    const targetPage = document.getElementById(pageName);
    if (targetPage) {
        targetPage.classList.add('active');
        console.log('Page shown:', pageName);
    } else {
        console.error('Page not found:', pageName);
    }

    // Update navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    
    const activeNavLink = document.querySelector(`[data-page="${pageName}"]`);
    if (activeNavLink) {
        activeNavLink.classList.add('active');
    }

    currentPage = pageName;

    // Initialize page-specific functionality
    if (pageName === 'data-visualization') {
        initializeCharts();
    }
}

// Form Validation Setup
function setupFormValidation() {
    const forms = document.querySelectorAll('form');
    forms.forEach(form => {
        form.addEventListener('submit', function(e) {
            if (!form.checkValidity()) {
                e.preventDefault();
                e.stopPropagation();
            }
            form.classList.add('was-validated');
        });
    });
}

// Crop Recommendation Handler
async function handleCropRecommendation(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);
    
    // Show loading spinner
    showLoadingSpinner();
    
    try {
        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // Get recommendations (this would be replaced with actual API call)
        const recommendations = await getCropRecommendations(data);
        
        // Display results
        displayCropRecommendations(recommendations);
        
        // Hide loading spinner
        hideLoadingSpinner();
        
    } catch (error) {
        console.error('Error getting crop recommendations:', error);
        hideLoadingSpinner();
        showAlert('Error getting recommendations. Please try again.', 'danger');
    }
}

// Yield Prediction Handler
async function handleYieldPrediction(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);
    
    // Show loading spinner
    showLoadingSpinner();
    
    try {
        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 2500));
        
        // Get yield prediction (this would be replaced with actual API call)
        const prediction = await getYieldPrediction(data);
        
        // Display results
        displayYieldPrediction(prediction);
        
        // Hide loading spinner
        hideLoadingSpinner();
        
    } catch (error) {
        console.error('Error getting yield prediction:', error);
        hideLoadingSpinner();
        showAlert('Error getting yield prediction. Please try again.', 'danger');
    }
}

// Feedback Submission Handler
async function handleFeedbackSubmission(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);
    
    try {
        // Simulate API call
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Submit feedback (this would be replaced with actual API call)
        await submitFeedback(data);
        
        // Show success message
        document.getElementById('feedbackSuccess').style.display = 'block';
        
        // Reset form
        e.target.reset();
        
        // Hide success message after 5 seconds
        setTimeout(() => {
            document.getElementById('feedbackSuccess').style.display = 'none';
        }, 5000);
        
    } catch (error) {
        console.error('Error submitting feedback:', error);
        showAlert('Error submitting feedback. Please try again.', 'danger');
    }
}

// Get Crop Recommendations (API call)
async function getCropRecommendations(data) {
    try {
        const response = await fetch('/api/crop-recommendation', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        if (response.ok) {
            const result = await response.json();
            return [{
                name: result.predicted_crop,
                suitability: result.confidence,
                expectedYield: result.crop_info.expected_yield_range,
                soilConditions: result.crop_info.optimal_conditions,
                image: getCropEmoji(result.predicted_crop)
            }];
        } else {
            throw new Error('API call failed');
        }
    } catch (error) {
        console.log('Using mock data due to API error:', error);
        // Fallback to mock data
        const mockRecommendations = [
        {
            name: 'Paddy',
            suitability: 95,
            expectedYield: '2000-2500 kg/acre',
            soilConditions: 'Well-drained, slightly acidic to neutral pH',
            image: '🌾'
        },
        {
            name: 'Maize',
            suitability: 88,
            expectedYield: '1500-2000 kg/acre',
            soilConditions: 'Well-drained, fertile soil with good organic matter',
            image: '🌽'
        },
        {
            name: 'Sugarcane',
            suitability: 82,
            expectedYield: '80000-100000 kg/acre',
            soilConditions: 'Deep, well-drained soil with good water holding capacity',
            image: '🎋'
        },
        {
            name: 'Groundnut',
            suitability: 75,
            expectedYield: '800-1200 kg/acre',
            soilConditions: 'Sandy loam to clay loam with good drainage',
            image: '🥜'
        }
    ];
    
    return mockRecommendations;
}

// Get Yield Prediction (API call)
async function getYieldPrediction(data) {
    try {
        const response = await fetch('/api/yield-prediction', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        if (response.ok) {
            const result = await response.json();
            return {
                predictedYield: Math.round(result.predicted_yield),
                confidenceLevel: Math.round(result.confidence),
                chartData: result.yield_trend || generateYieldChartData()
            };
        } else {
            throw new Error('API call failed');
        }
    } catch (error) {
        console.log('Using mock data due to API error:', error);
        // Fallback to mock data
        const baseYield = Math.random() * 1000 + 1000; // Random yield between 1000-2000
        const confidence = Math.random() * 20 + 80; // Random confidence between 80-100%
        
        return {
            predictedYield: Math.round(baseYield),
            confidenceLevel: Math.round(confidence),
            chartData: generateYieldChartData()
        };
    }
}

// Submit Feedback (API call)
async function submitFeedback(data) {
    try {
        const response = await fetch('/api/feedback', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        if (response.ok) {
            const result = await response.json();
            return { success: true, message: result.message };
        } else {
            throw new Error('API call failed');
        }
    } catch (error) {
        console.log('Using mock feedback due to API error:', error);
        // Fallback to mock data
        return { success: true, message: 'Feedback submitted successfully' };
    }
}

// Helper function to get crop emoji
function getCropEmoji(cropName) {
    const cropEmojis = {
        'Paddy': '🌾',
        'Maize': '🌽',
        'Sugarcane': '🎋',
        'Groundnut': '🥜',
        'Soybean': '🫘',
        'Ragi': '🌾',
        'Cotton': '🌿',
        'Millets': '🌾'
    };
    return cropEmojis[cropName] || '🌱';
}

// Display Crop Recommendations
function displayCropRecommendations(recommendations) {
    const resultsSection = document.getElementById('cropResults');
    const cropCards = document.getElementById('cropCards');
    
    // Clear previous results
    cropCards.innerHTML = '';
    
    // Create crop cards
    recommendations.forEach(crop => {
        const card = document.createElement('div');
        card.className = 'col-md-6 col-lg-3';
        card.innerHTML = `
            <div class="crop-card">
                <div class="crop-image mb-3" style="font-size: 3rem;">${crop.image}</div>
                <h5>${crop.name}</h5>
                <div class="crop-info">
                    <p><strong>Suitability:</strong> ${crop.suitability}%</p>
                    <p><strong>Expected Yield:</strong> ${crop.expectedYield}</p>
                    <p><strong>Soil Conditions:</strong> ${crop.soilConditions}</p>
                </div>
            </div>
        `;
        cropCards.appendChild(card);
    });
    
    // Show results section
    resultsSection.style.display = 'block';
    resultsSection.scrollIntoView({ behavior: 'smooth' });
}

// Display Yield Prediction
function displayYieldPrediction(prediction) {
    const resultsSection = document.getElementById('yieldResults');
    
    // Update prediction values
    document.getElementById('predictedYield').textContent = prediction.predictedYield;
    document.getElementById('confidenceLevel').textContent = prediction.confidenceLevel + '%';
    
    // Create/update chart
    createYieldChart(prediction.chartData);
    
    // Show results section
    resultsSection.style.display = 'block';
    resultsSection.scrollIntoView({ behavior: 'smooth' });
}

// Initialize Charts
function initializeCharts() {
    if (currentPage === 'data-visualization') {
        createDistrictYieldChart();
        createCropDistributionChart();
        createSoilNutrientChart();
    }
}

// Create District Yield Chart
function createDistrictYieldChart() {
    const ctx = document.getElementById('districtYieldChart');
    if (!ctx) return;
    
    const chart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: sampleData.districts.map(d => d.name),
            datasets: [{
                label: 'Average Yield (kg/acre)',
                data: sampleData.districts.map(d => d.yield),
                backgroundColor: 'rgba(76, 175, 80, 0.8)',
                borderColor: 'rgba(76, 175, 80, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Yield (kg/acre)'
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: 'Districts'
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
}

// Create Crop Distribution Chart
function createCropDistributionChart() {
    const ctx = document.getElementById('cropDistributionChart');
    if (!ctx) return;
    
    const chart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: sampleData.crops.map(c => c.name),
            datasets: [{
                data: sampleData.crops.map(c => c.percentage),
                backgroundColor: [
                    'rgba(76, 175, 80, 0.8)',
                    'rgba(33, 150, 243, 0.8)',
                    'rgba(129, 199, 132, 0.8)',
                    'rgba(255, 193, 7, 0.8)',
                    'rgba(156, 39, 176, 0.8)',
                    'rgba(255, 87, 34, 0.8)',
                    'rgba(158, 158, 158, 0.8)'
                ],
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 20,
                        usePointStyle: true
                    }
                }
            }
        }
    });
}

// Create Soil Nutrient Chart
function createSoilNutrientChart() {
    const ctx = document.getElementById('soilNutrientChart');
    if (!ctx) return;
    
    const chart = new Chart(ctx, {
        type: 'radar',
        data: {
            labels: ['Nitrogen', 'Phosphorus', 'Potassium'],
            datasets: [{
                label: 'Average Levels',
                data: [
                    sampleData.soilNutrients.nitrogen.avg,
                    sampleData.soilNutrients.phosphorus.avg,
                    sampleData.soilNutrients.potassium.avg
                ],
                backgroundColor: 'rgba(76, 175, 80, 0.2)',
                borderColor: 'rgba(76, 175, 80, 1)',
                borderWidth: 2,
                pointBackgroundColor: 'rgba(76, 175, 80, 1)',
                pointBorderColor: '#fff',
                pointHoverBackgroundColor: '#fff',
                pointHoverBorderColor: 'rgba(76, 175, 80, 1)'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                r: {
                    beginAtZero: true,
                    max: 150,
                    title: {
                        display: true,
                        text: 'Nutrient Levels'
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
}

// Create Yield Chart
function createYieldChart(chartData) {
    const ctx = document.getElementById('yieldChart');
    if (!ctx) return;
    
    if (yieldChart) {
        yieldChart.destroy();
    }
    
    yieldChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: chartData.labels,
            datasets: [{
                label: 'Predicted Yield',
                data: chartData.data,
                backgroundColor: 'rgba(33, 150, 243, 0.2)',
                borderColor: 'rgba(33, 150, 243, 1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Yield (kg/acre)'
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: 'Time Period'
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
}

// Generate Yield Chart Data
function generateYieldChartData() {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    const data = [];
    
    for (let i = 0; i < months.length; i++) {
        data.push(Math.random() * 500 + 1000);
    }
    
    return {
        labels: months,
        data: data
    };
}

// Show Loading Spinner
function showLoadingSpinner() {
    document.getElementById('loadingSpinner').style.display = 'flex';
}

// Hide Loading Spinner
function hideLoadingSpinner() {
    document.getElementById('loadingSpinner').style.display = 'none';
}

// Show Alert
function showAlert(message, type = 'info') {
    // Create alert element
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    // Insert at the top of the current page
    const currentPageElement = document.querySelector('.page.active');
    currentPageElement.insertBefore(alertDiv, currentPageElement.firstChild);
    
    // Auto-dismiss after 5 seconds
    setTimeout(() => {
        if (alertDiv.parentNode) {
            alertDiv.remove();
        }
    }, 5000);
}

// Utility Functions
function formatNumber(num) {
    return num.toLocaleString();
}

function validateForm(form) {
    const requiredFields = form.querySelectorAll('[required]');
    let isValid = true;
    
    requiredFields.forEach(field => {
        if (!field.value.trim()) {
            isValid = false;
            field.classList.add('is-invalid');
        } else {
            field.classList.remove('is-invalid');
        }
    });
    
    return isValid;
}

// Export functions for potential use in other scripts
window.SmartCrop = {
    showPage,
    showAlert,
    formatNumber,
    validateForm
};
