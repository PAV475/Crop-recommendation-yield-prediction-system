# 🚀 SmartCrop Karnataka - How to Run

## 📋 Prerequisites

- **Python 3.8+** installed
- **pip** (Python package manager)
- **Web browser** (Chrome, Firefox, Edge, etc.)

## 🛠️ Installation Steps

### 1. Install Python Dependencies

```bash
# Open terminal/command prompt in project folder
pip install Flask Flask-CORS pandas numpy scikit-learn scipy matplotlib seaborn requests python-dateutil pytz
```

### 2. Verify Installation

```bash
# Check if all packages are installed
python -c "import flask, pandas, numpy, sklearn; print('✅ All dependencies installed successfully!')"
```

## 🏃‍♂️ Running the Project

### Method 1: Command Line/Terminal

```bash
# Navigate to project folder
cd "c:\Users\pavip\OneDrive\Desktop\final majorproject (1)"

# Run the server
python app.py
```

### Method 2: VS Code

1. **Open VS Code**
2. **Open Project Folder**: File → Open Folder → Select project folder
3. **Open Terminal**: `Ctrl + ` ` (backtick) or Terminal → New Terminal
4. **Run Server**:
   ```bash
   python app.py
   ```

### Method 3: Using Run Scripts

#### Windows (Batch File)
```bash
# Double-click this file or run in terminal
start_server.bat
```

#### Python Script
```bash
python run_server.py
```

## 🌐 Accessing the Application

Once the server is running, open your web browser and navigate to:

- **Main Application**: http://localhost:5000
- **Login Page**: http://localhost:5000/login
- **Signup Page**: http://localhost:5000/signup
- **Admin Panel**: http://localhost:5000/admin

## 🔑 Admin Login

- **Username**: `admin`
- **Password**: `admin123`

## 📱 Features Available

### User Features
- ✅ User registration and login
- ✅ Crop recommendation system
- ✅ Yield prediction
- ✅ Weather data integration
- ✅ Market price information
- ✅ Feedback submission

### Admin Features
- ✅ Session management
- ✅ Feedback management
- ✅ Admin profile settings

## 🛠️ Troubleshooting

### Common Issues

#### 1. Port Already in Use
```bash
# Error: Address already in use
# Solution: Kill existing Python processes or use different port
taskkill /F /IM python.exe
# Then run python app.py again
```

#### 2. Module Not Found
```bash
# Error: ModuleNotFoundError: No module named 'flask'
# Solution: Install missing dependencies
pip install Flask Flask-CORS pandas numpy scikit-learn
```

#### 3. Unicode Encoding Error
```bash
# Error: UnicodeEncodeError with emojis
# Solution: Set UTF-8 encoding
set PYTHONIOENCODING=utf-8 && python app.py
# Or in PowerShell:
$env:PYTHONIOENCODING="utf-8"; python app.py
```

#### 4. Model Loading Issues
```bash
# Error: Prediction failed
# Solution: Retrain models with current scikit-learn version
python crop_recommedation.py
```

### Database Issues

If you encounter database-related errors:

```bash
# Check database status
python -c "import sqlite3; conn=sqlite3.connect('smartcrop.db'); print('✅ Database accessible'); conn.close()"
```

## 📊 Project Structure

```
SmartCrop Karnataka/
├── app.py                 # Main Flask application
├── admin_panel.html       # Admin interface
├── admin_panel.js         # Admin JavaScript
├── crop_recommedation.py  # Model training script
├── requirements.txt       # Python dependencies
├── smartcrop.db          # SQLite database
├── models/               # Trained ML models
├── static/               # CSS, JS, images
├── templates/            # HTML templates
└── karnataka_agricultural_dataset.csv  # Training data
```

## 🔧 Development Mode

For development with auto-reload:

```bash
# Set debug mode (auto-reload on code changes)
export FLASK_DEBUG=1  # Linux/Mac
set FLASK_DEBUG=1     # Windows
python app.py
```

## 📱 Mobile Access

Access from mobile devices on the same network:

1. Find your computer's IP address:
   ```bash
   ipconfig
   ```
2. Use: `http://[YOUR_IP]:5000`

## 🚀 Production Deployment

For production deployment, consider:

- **Gunicorn** or **Waitress** WSGI server
- **Environment variables** for sensitive data
- **HTTPS/SSL** certificate
- **Database backup** strategy

## 📞 Support

If you encounter issues:

1. Check the terminal output for error messages
2. Verify all dependencies are installed
3. Ensure Python 3.8+ is being used
4. Check if port 5000 is available

---

**🎉 Happy Farming with SmartCrop Karnataka!**
