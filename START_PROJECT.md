# 🚀 How to Start SmartCrop Project

## Quick Start

### Option 1: Using run_server.py (Recommended)
```bash
cd Major_project
python run_server.py
```

### Option 2: Using start_server.bat (Windows)
```bash
cd Major_project
start_server.bat
```

### Option 3: Direct Python Command
```bash
cd Major_project
python app.py
```

## 📋 Prerequisites

Make sure you have Python 3.8+ installed and dependencies installed:

```bash
pip install -r requirements.txt
```

Or install core dependencies:
```bash
pip install Flask Flask-CORS pandas numpy scikit-learn requests
```

## 🌐 Access the Application

Once the server starts, open your browser and visit:

- **Main Dashboard**: http://localhost:5000
- **Login Page**: http://localhost:5000/login
- **Signup Page**: http://localhost:5000/signup

## ✨ Features Available

1. **Dashboard**
   - Real-time weather data
   - Crop recommendations
   - Yield predictions
   - Market prices
   - Soil conditions

2. **Crop Recommendation**
   - AI-powered crop suggestions
   - Real-time weather integration
   - Profitability analysis

3. **Yield Prediction**
   - ML-based yield forecasting
   - Trend visualization
   - Market price integration

4. **Market Price**
   - Real-time crop prices
   - Price trends
   - Market analysis

5. **About & Contact**
   - Platform information
   - Contact details

6. **AI Chatbot**
   - Floating chat button
   - AI assistance

## 🛑 Stopping the Server

Press `Ctrl+C` in the terminal where the server is running.

## ⚠️ Troubleshooting

### Port 5000 Already in Use
If you get an error about port 5000 being in use:
1. Find the process: `netstat -ano | findstr :5000`
2. Kill the process or change the port in `app.py`

### Missing Dependencies
If you see import errors:
```bash
pip install -r requirements.txt
```

### Server Not Starting
1. Check Python version: `python --version` (should be 3.8+)
2. Check if all files exist in the Major_project directory
3. Look for error messages in the terminal

## 📝 Notes

- The server runs in debug mode by default
- Models are loaded from the `models/` directory
- Dataset is loaded from `karnataka_agricultural_dataset.csv`
- API keys are configured in `app.py`

---

**Your SmartCrop project is ready to run! 🎉**
