# 🚀 Quick Start Guide - SmartCrop Project

## ✅ Server Status

The Flask server should now be running! 

## 🌐 Access the Application

Open your web browser and visit:

### Main Pages:
- **Main Application**: http://localhost:5000
- **Login Page**: http://localhost:5000/login  
- **Signup Page**: http://localhost:5000/signup

### API Endpoints:
- **Health Check**: http://localhost:5000/health
- **Weather API**: http://localhost:5000/api/weather?district=Bangalore%20Urban
- **Market Prices**: http://localhost:5000/api/market-prices

## 📋 What's Available

### 1. **Login/Signup Pages**
   - Beautiful dark green theme
   - Glowing animations
   - Responsive design

### 2. **Dashboard**
   - Real-time weather data
   - Crop recommendations
   - Yield predictions
   - Market prices
   - AI assistant

### 3. **Crop Recommendation**
   - Input soil parameters
   - Auto-fetch weather when district is selected
   - AI-powered recommendations
   - Profitability analysis

### 4. **Yield Prediction**
   - Predict crop yield
   - Market price integration
   - Profitability calculations

### 5. **Market Prices**
   - Real-time crop prices
   - Multiple markets displayed

## 🔧 If Server is Not Running

### Option 1: Use the run script
```powershell
cd Major_project
python run_server.py
```

### Option 2: Run directly
```powershell
cd Major_project
python app.py
```

### Option 3: Use batch file (Windows)
Double-click `start_server.bat`

## 🛠️ Troubleshooting

### Port 5000 Already in Use
```powershell
# Find process using port 5000
netstat -ano | findstr :5000

# Kill the process (replace PID with actual process ID)
taskkill /PID <PID> /F
```

### Dependencies Missing
```powershell
pip install Flask Flask-CORS pandas numpy scikit-learn requests
```

### Check Server Status
```powershell
# Check if port 5000 is listening
netstat -ano | findstr :5000

# Test server response
Invoke-WebRequest -Uri "http://localhost:5000/health" -UseBasicParsing
```

## 📱 Features

- ✅ Modern UI with dark green theme
- ✅ Fully responsive (mobile, tablet, desktop)
- ✅ Real-time weather integration
- ✅ Market price API integration
- ✅ AI-powered recommendations
- ✅ Profitability calculations
- ✅ Interactive AI chatbot
- ✅ Smooth animations

## 🎯 Next Steps

1. Open http://localhost:5000 in your browser
2. Try the login/signup pages
3. Explore the dashboard
4. Test crop recommendations
5. Check yield predictions
6. View market prices

## 📞 Support

If you encounter any issues:
1. Check the terminal for error messages
2. Verify all dependencies are installed
3. Ensure Python 3.8+ is installed
4. Check that port 5000 is available

---

**Enjoy using SmartCrop! 🌾**


