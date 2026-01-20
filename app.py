# SmartCrop Karnataka - Flask Backend Application
from flask import Flask, request, jsonify, render_template, send_from_directory, send_file, session, redirect, url_for
from flask_cors import CORS
import pandas as pd
import numpy as np
import pickle
import os
import sqlite3
import json
from datetime import datetime, timedelta
import warnings
import requests
import hashlib
import re
warnings.filterwarnings('ignore')
   

# Initialize Flask app
app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Configuration
app.config['SECRET_KEY'] = 'smartcrop-karnataka-2025'
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size

# Performance/feature flags
# When True, external APIs (weather, market prices) are used for
# real-time temperature, humidity, rainfall, and market prices.
USE_EXTERNAL_APIS = True

# Admin credentials (in production, use environment variables and hashed passwords)
ADMIN_USERNAME = 'admin'
ADMIN_PASSWORD = 'admin123'  # Change this in production!
ADMIN_FILE = 'admin_data.json'

# API Configuration
WEATHER_API_KEY = '7669b9ea829d2f0f7d2f6a84a2993979'
WEATHER_API_URL = 'https://api.openweathermap.org/data/2.5/weather'
MARKET_PRICE_API_URL = 'https://agmarknet.ceda.ashoka.edu.in/api/v1/market_price'

# District to city mapping for weather API (Karnataka districts)
DISTRICT_CITY_MAP = {
    'Bangalore Urban': 'Bangalore',
    'Mysuru': 'Mysore',
    'Tumakuru': 'Tumkur',
    'Mandya': 'Mandya',
    'Hassan': 'Hassan',
    'Shivamogga': 'Shimoga',
    'Davanagere': 'Davangere',
    'Ballari': 'Bellary',
    'Kolar': 'Kolar',
    'Chitradurga': 'Chitradurga'
}

# Global variables for models
crop_recommendation_model = None
yield_prediction_model = None
dataset = None

DB_PATH = os.path.join(os.path.dirname(__file__), 'smartcrop.db')


def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """Initialize SQLite database with Users, UserSessions, and UserActivity tables"""
    conn = get_db_connection()
    cur = conn.cursor()

    # Users table
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'user',
            is_active INTEGER NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL,
            updated_at TEXT,
            last_login_at TEXT,
            last_logout_at TEXT
        )
        """
    )

    # Password reset tokens table
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS password_resets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            token TEXT NOT NULL UNIQUE,
            expires_at TEXT NOT NULL,
            used INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            FOREIGN KEY(user_id) REFERENCES users(id)
        )
        """
    )

    # User sessions table
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS user_sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            session_id TEXT NOT NULL,
            user_id INTEGER NOT NULL,
            login_time TEXT NOT NULL,
            logout_time TEXT,
            ip_address TEXT,
            user_agent TEXT,
            FOREIGN KEY(user_id) REFERENCES users(id)
        )
        """
    )

    # User activity table
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS user_activity (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            action TEXT NOT NULL,
            page TEXT,
            timestamp TEXT NOT NULL,
            ip_address TEXT,
            FOREIGN KEY(user_id) REFERENCES users(id)
        )
        """
    )

    conn.commit()
    conn.close()


def find_user_by_email(email):
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM users WHERE email = ?", (email.lower(),))
    user = cur.fetchone()
    conn.close()
    return user


def create_password_reset_token(user_id, expires_minutes=30):
    now = datetime.now()
    expires_at = now + timedelta(minutes=expires_minutes)
    token = hashlib.sha256(f"{user_id}-{now.isoformat()}-{uuid.uuid4()}".encode()).hexdigest()

    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO password_resets (user_id, token, expires_at, used, created_at) VALUES (?, ?, ?, 0, ?)",
        (user_id, token, expires_at.isoformat(), now.isoformat()),
    )
    conn.commit()
    conn.close()
    return token


def get_valid_password_reset(record_token):
    now = datetime.now().isoformat()
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute(
        """
        SELECT * FROM password_resets
        WHERE token = ? AND used = 0 AND expires_at > ?
        """,
        (record_token, now),
    )
    row = cur.fetchone()
    conn.close()
    return row


def mark_password_reset_used(record_id):
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute(
        "UPDATE password_resets SET used = 1 WHERE id = ?",
        (record_id,),
    )
    conn.commit()
    conn.close()


def create_user(name, email, password_hash, role='user'):
    now = datetime.now().isoformat()
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO users (name, email, password_hash, role, created_at, is_active) VALUES (?, ?, ?, ?, ?, 1)",
        (name, email.lower(), password_hash, role, now),
    )
    user_id = cur.lastrowid
    conn.commit()
    conn.close()
    return user_id


def log_user_session_start(user_id, session_id, ip_address=None, user_agent=None):
    now = datetime.now().isoformat()
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO user_sessions (session_id, user_id, login_time, ip_address, user_agent) VALUES (?, ?, ?, ?, ?)",
        (session_id, user_id, now, ip_address, user_agent),
    )
    session_row_id = cur.lastrowid
    cur.execute("UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?", (now, now, user_id))
    conn.commit()
    conn.close()
    return session_row_id


def log_user_session_end(session_id, user_id):
    now = datetime.now().isoformat()
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute(
        "UPDATE user_sessions SET logout_time = ? WHERE session_id = ? AND user_id = ? AND logout_time IS NULL",
        (now, session_id, user_id),
    )
    cur.execute("UPDATE users SET last_logout_at = ?, updated_at = ? WHERE id = ?", (now, now, user_id))
    conn.commit()
    conn.close()


def log_user_activity(user_id, action, page=None, ip_address=None):
    now = datetime.now().isoformat()
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO user_activity (user_id, action, page, timestamp, ip_address) VALUES (?, ?, ?, ?, ?)",
        (user_id, action, page, now, ip_address),
    )
    conn.commit()
    conn.close()


def get_current_user():
    """Return current logged-in user row (sqlite3.Row) or None"""
    user_id = session.get('user_id')
    if not user_id:
        return None
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM users WHERE id = ?", (user_id,))
    user = cur.fetchone()
    conn.close()
    return user

import uuid

# Session configuration
app.config['PERMANENT_SESSION_LIFETIME'] = timedelta(hours=24)


def ensure_session_ids():
    """Ensure the Flask session has our own session_id for DB logging"""
    if 'session_id' not in session:
        session['session_id'] = str(uuid.uuid4())


def require_login_for_page():
    """Helper to enforce login for page routes; redirects to login if not authenticated"""
    if not session.get('logged_in'):
        return redirect('/login')
    user = get_current_user()
    if not user or not user['is_active']:
        # Invalidate session if user missing or inactive
        session.clear()
        return redirect('/login')
    return None


def require_login_for_api():
    """Helper to enforce login for API routes; returns JSON 401 if not authenticated"""
    if not session.get('logged_in'):
        return jsonify({'success': False, 'error': 'Not authenticated'}), 401
    user = get_current_user()
    if not user or not user['is_active']:
        session.clear()
        return jsonify({'success': False, 'error': 'Account inactive'}), 401
    return None

# Load models and data
def load_models_and_data():
    global crop_recommendation_model, yield_prediction_model, dataset
    
    try:
        # Load trained models
        models_dir = "models"
        if os.path.exists(models_dir):
            crop_model_path = os.path.join(models_dir, "crop_recommender_pipeline.pkl")
            yield_model_path = os.path.join(models_dir, "yield_predictor_pipeline.pkl")
            
            if os.path.exists(crop_model_path):
                with open(crop_model_path, 'rb') as f:
                    crop_recommendation_model = pickle.load(f)
                print("[OK] Crop recommendation model loaded successfully")
            
            if os.path.exists(yield_model_path):
                with open(yield_model_path, 'rb') as f:
                    yield_prediction_model = pickle.load(f)
                print("[OK] Yield prediction model loaded successfully")
        
        # Load dataset
        dataset_path = "karnataka_agricultural_dataset.csv"
        if os.path.exists(dataset_path):
            dataset = pd.read_csv(dataset_path)
            print("[OK] Dataset loaded successfully")
            
    except Exception as e:
        print(f"[ERROR] Error loading models/data: {str(e)}")
        print("[WARNING] Running in demo mode with mock predictions")

# Initialize models and database on startup
init_db()
load_models_and_data()

# API Integration Functions
def get_weather_data(district):
    """
    Fetch real-time weather data for a given district
    """
    try:
        # Skip external API calls if disabled for performance
        if not USE_EXTERNAL_APIS:
            return None
        # Get city name from district
        city = DISTRICT_CITY_MAP.get(district, district)
        
        # OpenWeatherMap API call
        params = {
            'q': f'{city},Karnataka,IN',
            'appid': WEATHER_API_KEY,
            'units': 'metric'
        }
        
        response = requests.get(WEATHER_API_URL, params=params, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            # Get rainfall - try different possible keys
            rainfall = 0
            if 'rain' in data:
                if isinstance(data['rain'], dict):
                    rainfall = data['rain'].get('1h', data['rain'].get('3h', 0))
                else:
                    rainfall = data['rain']
            
            weather_data = {
                'temperature': data['main']['temp'],
                'humidity': data['main']['humidity'],
                'pressure': data['main']['pressure'],
                'rainfall': rainfall,  # Rainfall in mm
                'description': data['weather'][0]['description'],
                'wind_speed': data.get('wind', {}).get('speed', 0),
                'feels_like': data['main']['feels_like'],
                'city': data['name'],
                'timestamp': datetime.now().isoformat()
            }
            return weather_data
        else:
            print(f"[WARNING] Weather API returned status {response.status_code}")
            return None
            
    except Exception as e:
        print(f"[ERROR] Error fetching weather data: {str(e)}")
        return None

def get_market_prices():
    """
    Fetch real-time market prices for crops
    Returns default prices if API fails
    """
    # Default market prices (per kg in INR) as fallback
    default_prices = {
        'Paddy': {'price': 18.0, 'min_price': 16.0, 'max_price': 22.0},
        'Rice': {'price': 18.0, 'min_price': 16.0, 'max_price': 22.0},
        'Wheat': {'price': 20.0, 'min_price': 18.0, 'max_price': 24.0},
        'Maize': {'price': 19.0, 'min_price': 17.0, 'max_price': 23.0},
        'Cotton': {'price': 65.0, 'min_price': 60.0, 'max_price': 70.0},
        'Sugarcane': {'price': 3.0, 'min_price': 2.5, 'max_price': 3.5},
        'Groundnut': {'price': 55.0, 'min_price': 50.0, 'max_price': 60.0},
        'Ragi': {'price': 35.0, 'min_price': 30.0, 'max_price': 40.0},
        'Soybean': {'price': 45.0, 'min_price': 40.0, 'max_price': 50.0},
        'Jowar': {'price': 25.0, 'min_price': 22.0, 'max_price': 28.0},
        'Bajra': {'price': 22.0, 'min_price': 20.0, 'max_price': 25.0}
    }
    
    try:
        # Skip external API calls if disabled for performance
        if not USE_EXTERNAL_APIS:
            return default_prices

        response = requests.get(MARKET_PRICE_API_URL, timeout=3)
        
        if response.status_code == 200:
            data = response.json()
            
            # Process market price data
            # The API structure may vary, so we'll handle different formats
            if isinstance(data, list):
                # If it's a list of price records
                prices = {}
                for record in data:
                    crop_name = record.get('commodity', record.get('crop', ''))
                    price = record.get('price', record.get('modal_price', 0))
                    if crop_name and price:
                        # Handle multiple entries for same crop (take average or latest)
                        if crop_name not in prices:
                            prices[crop_name] = []
                        prices[crop_name].append(float(price))
                
                # Average prices for crops with multiple entries
                market_prices = {}
                for crop, price_list in prices.items():
                    market_prices[crop] = {
                        'price': sum(price_list) / len(price_list),
                        'min_price': min(price_list),
                        'max_price': max(price_list),
                        'count': len(price_list)
                    }
                
                # Merge with defaults for crops not in API response
                for crop, price_data in default_prices.items():
                    if crop not in market_prices:
                        market_prices[crop] = price_data
                
                return market_prices
            elif isinstance(data, dict):
                # If it's a dictionary structure, merge with defaults
                merged = default_prices.copy()
                merged.update(data)
                return merged
            else:
                print("[WARNING] Unexpected market price API response format, using defaults")
                return default_prices
        else:
            print(f"[WARNING] Market price API returned status {response.status_code}, using defaults")
            return default_prices
            
    except Exception as e:
        print(f"[ERROR] Error fetching market prices: {str(e)}, using defaults")
        return default_prices

def calculate_profitability(crop_name, predicted_yield, market_prices):
    """
    Calculate profitability score for a crop based on market prices and predicted yield
    """
    if not market_prices:
        return None
    
    # Normalize crop name for matching
    crop_lower = crop_name.lower()
    
    # Find matching crop in market prices
    crop_price = None
    crop_price_data = None
    for crop, price_data in market_prices.items():
        if crop_lower in crop.lower() or crop.lower() in crop_lower:
            crop_price_data = price_data
            crop_price = price_data.get('price', price_data) if isinstance(price_data, dict) else price_data
            break
    
    if crop_price is None:
        # Try common crop name mappings
        crop_mappings = {
            'paddy': 'rice',
            'ragi': 'finger millet',
            'groundnut': 'groundnut'
        }
        for key, value in crop_mappings.items():
            if key in crop_lower:
                for crop, price_data in market_prices.items():
                    if value in crop.lower():
                        crop_price_data = price_data
                        crop_price = price_data.get('price', price_data) if isinstance(price_data, dict) else price_data
                        break
                break
    
    if crop_price:
        # Extract min and max prices if available
        min_price = None
        max_price = None
        if isinstance(crop_price_data, dict):
            min_price = crop_price_data.get('min_price')
            max_price = crop_price_data.get('max_price')
        
        # Calculate estimated revenue (price per kg * yield in kg)
        # Assuming yield is in kg/acre
        estimated_revenue = float(crop_price) * float(predicted_yield)
        
        # Calculate profitability score (0-100)
        # This is a simplified calculation - in reality, you'd consider costs too
        # For now, we'll use a relative scoring based on price and yield
        profitability_score = min(100, (estimated_revenue / 10000) * 10)  # Normalized score
        
        result = {
            'market_price_per_kg': round(crop_price, 2),
            'market_price_inr': f'₹{round(crop_price, 2)}',
            'predicted_yield_kg': round(predicted_yield, 2),
            'estimated_revenue': round(estimated_revenue, 2),
            'estimated_revenue_inr': f'₹{round(estimated_revenue, 2):,.2f}',
            'profitability_score': round(profitability_score, 2)
        }
        
        # Add min and max prices if available
        if min_price is not None:
            result['min_price'] = round(min_price, 2)
        if max_price is not None:
            result['max_price'] = round(max_price, 2)
        
        return result
    
    return None

# Routes
@app.route('/')
def index():
    """Serve the main HTML page (will redirect to login if not authenticated)"""
    try:
        # Enforce login and active account
        guard = require_login_for_page()
        if guard is not None:
            return guard

        # Log page visit as dashboard (SPA entry point)
        user = get_current_user()
        if user:
            log_user_activity(user['id'], 'page_visit', page='dashboard', ip_address=request.remote_addr)

        file_path = os.path.join(os.path.dirname(__file__), 'index_new.html')
        return send_file(file_path)
    except Exception as e:
        return f"Error loading main page: {str(e)}", 404

@app.route('/login')
def login():
    """Serve the unified auth page (defaults to login tab)"""
    try:
        file_path = os.path.join(os.path.dirname(__file__), 'auth.html')
        return send_file(file_path)
    except Exception as e:
        return f"Error loading auth page: {str(e)}", 404

@app.route('/login.html')
def login_html():
    """Serve the unified auth page (alternative route)"""
    try:
        file_path = os.path.join(os.path.dirname(__file__), 'auth.html')
        return send_file(file_path)
    except Exception as e:
        return f"Error loading auth page: {str(e)}", 404

@app.route('/signup')
def signup():
    """Serve the unified auth page (defaults to signup tab)"""
    try:
        file_path = os.path.join(os.path.dirname(__file__), 'auth.html')
        return send_file(file_path)
    except Exception as e:
        return f"Error loading auth page: {str(e)}", 404

@app.route('/signup.html')
def signup_html():
    """Serve the unified auth page (alternative route)"""
    try:
        file_path = os.path.join(os.path.dirname(__file__), 'auth.html')
        return send_file(file_path)
    except Exception as e:
        return f"Error loading auth page: {str(e)}", 404

@app.route('/signin')
def signin():
    """Alias for login page - serves unified auth page"""
    try:
        file_path = os.path.join(os.path.dirname(__file__), 'auth.html')
        return send_file(file_path)
    except Exception as e:
        return f"Error loading auth page: {str(e)}", 404

@app.route('/auth')
def auth():
    """Unified authentication page"""
    try:
        file_path = os.path.join(os.path.dirname(__file__), 'auth.html')
        return send_file(file_path)
    except Exception as e:
        return f"Error loading auth page: {str(e)}", 404


@app.route('/forgot-password')
def forgot_password_page():
    try:
        file_path = os.path.join(os.path.dirname(__file__), 'forgot_password.html')
        if os.path.exists(file_path):
            return send_file(file_path)
        # Fallback to auth page if specific file missing
        fallback = os.path.join(os.path.dirname(__file__), 'auth.html')
        return send_file(fallback)
    except Exception as e:
        return f"Error loading forgot password page: {str(e)}", 404


@app.route('/reset-password')
def reset_password_page():
    try:
        file_path = os.path.join(os.path.dirname(__file__), 'reset_password.html')
        if os.path.exists(file_path):
            return send_file(file_path)
        # Fallback to auth page if specific file missing
        fallback = os.path.join(os.path.dirname(__file__), 'auth.html')
        return send_file(fallback)
    except Exception as e:
        return f"Error loading reset password page: {str(e)}", 404

@app.route('/<path:filename>')
def serve_static(filename):
    """Serve static files"""
    try:
        file_path = os.path.join(os.path.dirname(__file__), filename)
        if not os.path.exists(file_path):
            return f"File not found: {filename}", 404
        
        if filename.endswith('.html'):
            # Only allow unauthenticated access to auth/login/signup pages
            public_html = {'auth.html', 'login.html', 'signup.html', 'login.html', 'signup.html'}
            if filename not in public_html and not session.get('logged_in'):
                auth_path = os.path.join(os.path.dirname(__file__), 'auth.html')
                return send_file(auth_path)
            return send_file(file_path)
        elif filename.endswith('.css'):
            return send_file(file_path, mimetype='text/css')
        elif filename.endswith('.js'):
            return send_file(file_path, mimetype='application/javascript')
        else:
            return send_file(file_path)
    except Exception as e:
        return f"File not found: {filename} - {str(e)}", 404

@app.route('/static/<path:filename>')
def static_files(filename):
    """Serve static files"""
    try:
        return send_from_directory('static', filename)
    except Exception as e:
        return f"File not found: {filename}", 404

@app.route('/login_styles.css')
def login_styles():
    """Serve login stylesheet"""
    try:
        file_path = os.path.join(os.path.dirname(__file__), 'login_styles.css')
        return send_file(file_path, mimetype='text/css')
    except Exception as e:
        return f"Error loading CSS: {str(e)}", 404

@app.route('/styles_new.css')
def styles_new():
    """Serve main stylesheet"""
    try:
        file_path = os.path.join(os.path.dirname(__file__), 'styles_new.css')
        return send_file(file_path, mimetype='text/css')
    except Exception as e:
        return f"Error loading CSS: {str(e)}", 404

@app.route('/script_new.js')
def script_new():
    """Serve main JavaScript"""
    try:
        file_path = os.path.join(os.path.dirname(__file__), 'script_new.js')
        return send_file(file_path, mimetype='application/javascript')
    except Exception as e:
        return f"Error loading JS: {str(e)}", 404

@app.route('/api/crop-recommendation', methods=['POST'])
def crop_recommendation():
    """
    API endpoint for crop recommendation
    Expected input: {
        'district': str,
        'soilType': str,
        'ph': float,
        'nitrogen': float,
        'phosphorus': float,
        'potassium': float,
        'rainfall': float,
        'temperature': float,
        'humidity': float,
        'organicCarbon': float
    }
    """
    try:
        data = request.get_json()
        
        # Validate input data
        required_fields = ['ph', 'nitrogen', 'phosphorus', 'potassium', 'rainfall', 'temperature', 'humidity', 'organicCarbon']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'Missing required field: {field}'}), 400
        
        # Prepare input for model
        input_data = {
            'N': float(data['nitrogen']),
            'P': float(data['phosphorus']),
            'K': float(data['potassium']),
            'pH': float(data['ph']),
            'Organic_Carbon': float(data['organicCarbon']),
            'Temperature': float(data['temperature']),
            'Humidity': float(data['humidity']),
            'Rainfall': float(data['rainfall'])
        }
        
        # Create DataFrame for prediction
        input_df = pd.DataFrame([input_data])
        
        raw_predicted_crop = None
        top_recommendations = []
        
        if crop_recommendation_model is not None:
            # Use trained model
            raw_predicted_crop = crop_recommendation_model.predict(input_df)[0]
            predicted_crop = str(raw_predicted_crop)
            
            # Get confidence/probability if available and compute top-3 crops
            try:
                probabilities = crop_recommendation_model.predict_proba(input_df)[0]
                classes = crop_recommendation_model.classes_
                confidence = max(probabilities) * 100

                # Top 3 crops by probability
                top_indices = np.argsort(probabilities)[::-1][:3]
                for idx in top_indices:
                    crop_name = str(classes[idx])
                    prob_percent = float(probabilities[idx] * 100)
                    top_recommendations.append({
                        'crop': crop_name,
                        'confidence': round(prob_percent, 2)
                    })

                # Ensure predicted_crop matches the highest-ranked crop
                if top_recommendations:
                    predicted_crop = top_recommendations[0]['crop']
            except:
                confidence = 85.0  # Default confidence

            # Post-processing: avoid suggesting Paddy in clearly non-paddy conditions
            try:
                n_val = input_data['N']
                p_val = input_data['P']
                k_val = input_data['K']
                ph_val = input_data['pH']
                temp_val = input_data['Temperature']
                hum_val = input_data['Humidity']
                rain_val = input_data['Rainfall']

                if predicted_crop.lower() == 'paddy':
                    # Very dry and warm, low humidity -> prefer dryland crops
                    if rain_val < 300 and hum_val < 60:
                        if ph_val >= 7.5:
                            predicted_crop = 'Groundnut'
                        elif temp_val >= 30:
                            predicted_crop = 'Maize'
                        else:
                            predicted_crop = 'Ragi'
                    # Moderately dry -> millets / maize
                    elif rain_val < 500:
                        if ph_val >= 7.5:
                            predicted_crop = 'Groundnut'
                        else:
                            predicted_crop = 'Ragi'
            except Exception as _:
                # If anything goes wrong in post-processing, keep original prediction
                pass
                
        else:
            # Mock prediction for demo
            raw_predicted_crop = "Paddy"
            predicted_crop = "Paddy"
            confidence = 88.5
            top_recommendations = [
                {"crop": "Paddy", "confidence": 95.0},
                {"crop": "Maize", "confidence": 88.0},
                {"crop": "Sugarcane", "confidence": 82.0},
            ]
        
        # Get additional crop information
        crop_info = get_crop_information(predicted_crop, data)
        
        # Get market prices for profitability calculation
        market_prices = get_market_prices()
        
        # Get predicted yield for profitability calculation
        # Use yield prediction model or estimate
        if yield_prediction_model is not None:
            input_data_yield = input_data.copy()
            input_data_yield['Crop'] = predicted_crop
            input_df_yield = pd.DataFrame([input_data_yield])
            try:
                predicted_yield = yield_prediction_model.predict(input_df_yield)[0]
            except:
                # Fallback to default yield ranges
                crop_yield_ranges = {
                    'Paddy': 2000, 'Maize': 1500, 'Sugarcane': 90000,
                    'Groundnut': 1000, 'Ragi': 800, 'Soybean': 1200
                }
                predicted_yield = crop_yield_ranges.get(predicted_crop, 1500)
        else:
            # Use default yield ranges
            crop_yield_ranges = {
                'Paddy': 2000, 'Maize': 1500, 'Sugarcane': 90000,
                'Groundnut': 1000, 'Ragi': 800, 'Soybean': 1200
            }
            predicted_yield = crop_yield_ranges.get(predicted_crop, 1500)
        
        # Calculate profitability for main predicted crop
        profitability = calculate_profitability(predicted_crop, predicted_yield, market_prices)

        # Calculate yield and profitability for top 3 crops
        top_crops_detail = []
        # If top_recommendations is empty, fall back to the single predicted crop
        crops_for_detail = top_recommendations if top_recommendations else [
            {
                'crop': predicted_crop,
                'confidence': round(confidence, 2) if 'confidence' in locals() else 85.0
            }
        ]

        for rec in crops_for_detail:
            crop_name = str(rec.get('crop', predicted_crop))

            # Predict yield for this crop
            if yield_prediction_model is not None:
                input_data_yield_i = input_data.copy()
                input_data_yield_i['Crop'] = crop_name
                input_df_yield_i = pd.DataFrame([input_data_yield_i])
                try:
                    predicted_yield_i = float(yield_prediction_model.predict(input_df_yield_i)[0])
                except:
                    crop_yield_ranges = {
                        'Paddy': 2000, 'Maize': 1500, 'Sugarcane': 90000,
                        'Groundnut': 1000, 'Ragi': 800, 'Soybean': 1200
                    }
                    predicted_yield_i = float(crop_yield_ranges.get(crop_name, 1500))
            else:
                crop_yield_ranges = {
                    'Paddy': 2000, 'Maize': 1500, 'Sugarcane': 90000,
                    'Groundnut': 1000, 'Ragi': 800, 'Soybean': 1200
                }
                predicted_yield_i = float(crop_yield_ranges.get(crop_name, 1500))

            profitability_i = calculate_profitability(crop_name, predicted_yield_i, market_prices)

            top_crops_detail.append({
                'crop': crop_name,
                'confidence': float(rec.get('confidence', 0.0)),
                'predicted_yield': predicted_yield_i,
                'profitability': profitability_i
            })
        
        # Get real-time weather data if district is provided
        weather_data = None
        if 'district' in data and data['district']:
            weather_data = get_weather_data(data['district'])
        
        response = {
            'success': True,
            'predicted_crop': predicted_crop,
            'raw_predicted_crop': raw_predicted_crop,
            'confidence': round(confidence, 2),
            'top_recommendations': top_recommendations,
            'crop_info': crop_info,
            'top_crops_detail': top_crops_detail,
            'predicted_yield': round(predicted_yield, 2),
            'profitability': profitability,
            'weather_data': weather_data,
            'input_data': input_data,
            'timestamp': datetime.now().isoformat()
        }
        
        return jsonify(response)
        
    except Exception as e:
        return jsonify({'error': f'Prediction failed: {str(e)}'}), 500

@app.route('/api/yield-prediction', methods=['POST'])
def yield_prediction():
    """
    API endpoint for yield prediction
    Expected input: {
        'crop': str,
        'district': str,
        'nitrogen': float,
        'phosphorus': float,
        'potassium': float,
        'ph': float,
        'rainfall': float,
        'temperature': float,
        'humidity': float,
        'organicCarbon': float
    }
    """
    try:
        data = request.get_json()
        
        # Validate input data
        required_fields = ['crop', 'ph', 'nitrogen', 'phosphorus', 'potassium', 'rainfall', 'temperature', 'humidity', 'organicCarbon']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'Missing required field: {field}'}), 400
        
        # Prepare input for model
        input_data = {
            'N': float(data['nitrogen']),
            'P': float(data['phosphorus']),
            'K': float(data['potassium']),
            'pH': float(data['ph']),
            'Organic_Carbon': float(data['organicCarbon']),
            'Temperature': float(data['temperature']),
            'Humidity': float(data['humidity']),
            'Rainfall': float(data['rainfall']),
            'Crop': data['crop']
        }
        
        # Create DataFrame for prediction
        input_df = pd.DataFrame([input_data])
        
        if yield_prediction_model is not None:
            # Use trained model
            predicted_yield = yield_prediction_model.predict(input_df)[0]
            
            # Calculate confidence based on model performance
            confidence = 87.5  # This could be calculated from model validation metrics
            
        else:
            # Mock prediction for demo
            crop_yield_ranges = {
                'Paddy': (1500, 2500),
                'Maize': (1000, 2000),
                'Sugarcane': (80000, 100000),
                'Groundnut': (800, 1200),
                'Ragi': (600, 1000),
                'Soybean': (800, 1500),
                'Cotton': (300, 600),
                'Millets': (500, 900)
            }
            
            crop = data['crop']
            if crop in crop_yield_ranges:
                min_yield, max_yield = crop_yield_ranges[crop]
                predicted_yield = np.random.uniform(min_yield, max_yield)
            else:
                predicted_yield = np.random.uniform(1000, 2000)
            
            confidence = 82.3
        
        # Generate yield trend data for charts
        yield_trend = generate_yield_trend(predicted_yield)
        
        # Get market prices for profitability calculation
        market_prices = get_market_prices()
        
        # Calculate profitability
        profitability = calculate_profitability(data['crop'], predicted_yield, market_prices)
        
        response = {
            'success': True,
            'predicted_yield': round(predicted_yield, 2),
            'confidence': round(confidence, 2),
            'yield_trend': yield_trend,
            'profitability': profitability,
            'input_data': input_data,
            'timestamp': datetime.now().isoformat()
        }
        
        return jsonify(response)
        
    except Exception as e:
        return jsonify({'error': f'Prediction failed: {str(e)}'}), 500

@app.route('/api/feedback', methods=['POST'])
def submit_feedback():
    """
    API endpoint for submitting user feedback
    """
    try:
        data = request.get_json()
        
        # Validate required fields
        if 'message' not in data:
            return jsonify({'error': 'Missing required field: message'}), 400
        
        # Create feedback entry with all fields
        feedback_entry = {
            'id': int(datetime.now().timestamp() * 1000),  # Unique ID
            'name': data.get('name', 'Anonymous'),
            'email': data.get('email', ''),
            'subject': data.get('subject', 'General Feedback'),
            'category': data.get('category', 'General'),
            'message': data['message'],
            'rating': data.get('rating', None),
            'status': 'new',  # new, read, replied
            'timestamp': datetime.now().isoformat(),
            'ip_address': request.remote_addr
        }
        
        # Save feedback to JSON file
        feedback_file = 'feedback.json'
        feedbacks = []
        
        if os.path.exists(feedback_file):
            try:
                with open(feedback_file, 'r', encoding='utf-8') as f:
                    feedbacks = json.load(f)
            except:
                feedbacks = []
        
        feedbacks.append(feedback_entry)
        
        with open(feedback_file, 'w', encoding='utf-8') as f:
            json.dump(feedbacks, f, indent=2, ensure_ascii=False)
        
        response = {
            'success': True,
            'message': 'Feedback submitted successfully',
            'feedback_id': feedback_entry['id']
        }
        
        return jsonify(response)
        
    except Exception as e:
        return jsonify({'error': f'Failed to submit feedback: {str(e)}'}), 500

@app.route('/api/dataset-stats', methods=['GET'])
def dataset_stats():
    """
    API endpoint for getting dataset statistics
    """
    try:
        if dataset is None:
            return jsonify({'error': 'Dataset not loaded'}), 500
        
        # Calculate statistics
        stats = {
            'total_records': len(dataset),
            'districts': dataset['District'].nunique(),
            'crops': dataset['Crop'].nunique(),
            'avg_yield': round(dataset['Yield'].mean(), 2),
            'yield_range': {
                'min': round(dataset['Yield'].min(), 2),
                'max': round(dataset['Yield'].max(), 2)
            },
            'top_crops': dataset['Crop'].value_counts().head(5).to_dict(),
            'top_districts': dataset['District'].value_counts().head(5).to_dict()
        }
        
        return jsonify(stats)
        
    except Exception as e:
        return jsonify({'error': f'Failed to get dataset stats: {str(e)}'}), 500

@app.route('/api/weather', methods=['GET'])
def get_weather():
    """
    API endpoint for getting real-time weather data
    Query parameter: district (required)
    """
    try:
        district = request.args.get('district')
        if not district:
            return jsonify({'error': 'District parameter is required'}), 400
        
        weather_data = get_weather_data(district)
        
        if weather_data:
            return jsonify({
                'success': True,
                'weather': weather_data
            })
        else:
            return jsonify({
                'success': False,
                'error': 'Failed to fetch weather data',
                'message': 'Weather data unavailable. Please try again later.'
            }), 500
        
    except Exception as e:
        return jsonify({'error': f'Failed to get weather data: {str(e)}'}), 500

@app.route('/api/market-prices', methods=['GET', 'POST'])
def get_market_prices_endpoint():
    """
    API endpoint for getting real-time market prices
    Accepts district and crop as query parameters (GET) or JSON body (POST)
    """
    try:
        # Get parameters from either GET or POST request
        if request.method == 'POST':
            data = request.get_json() or {}
            district = data.get('district', '')
            crop = data.get('crop', '')
        else:
            district = request.args.get('district', '')
            crop = request.args.get('crop', '')
        
        # Get all market prices
        market_prices = get_market_prices()
        
        if not market_prices:
            return jsonify({
                'success': False,
                'error': 'Failed to fetch market prices',
                'message': 'Market price data unavailable. Please try again later.'
            }), 500
        
        # Filter by crop if provided
        filtered_prices = {}
        if crop:
            crop_lower = crop.lower()
            for crop_name, price_data in market_prices.items():
                if crop_lower in crop_name.lower() or crop_name.lower() in crop_lower:
                    filtered_prices[crop_name] = price_data
                    break
            # If no match found, use default prices
            if not filtered_prices:
                default_prices = {
                    'Paddy': {'price': 18.0, 'min_price': 16.0, 'max_price': 22.0},
                    'Rice': {'price': 18.0, 'min_price': 16.0, 'max_price': 22.0},
                    'Wheat': {'price': 20.0, 'min_price': 18.0, 'max_price': 24.0},
                    'Maize': {'price': 19.0, 'min_price': 17.0, 'max_price': 23.0},
                    'Cotton': {'price': 65.0, 'min_price': 60.0, 'max_price': 70.0},
                    'Sugarcane': {'price': 3.0, 'min_price': 2.5, 'max_price': 3.5},
                    'Groundnut': {'price': 55.0, 'min_price': 50.0, 'max_price': 60.0},
                    'Ragi': {'price': 35.0, 'min_price': 30.0, 'max_price': 40.0},
                    'Soybean': {'price': 45.0, 'min_price': 40.0, 'max_price': 50.0},
                    'Jowar': {'price': 25.0, 'min_price': 22.0, 'max_price': 28.0},
                    'Bajra': {'price': 22.0, 'min_price': 20.0, 'max_price': 25.0}
                }
                for crop_name, price_data in default_prices.items():
                    if crop_lower in crop_name.lower() or crop_name.lower() in crop_lower:
                        filtered_prices[crop_name] = price_data
                        break
        else:
            filtered_prices = market_prices
        
        # Prepare response
        response_data = {
            'success': True,
            'market_prices': filtered_prices,
            'district': district,
            'crop': crop,
            'timestamp': datetime.now().isoformat()
        }
        
        return jsonify(response_data)
        
    except Exception as e:
        return jsonify({'error': f'Failed to get market prices: {str(e)}'}), 500

# Helper Functions
def get_crop_information(crop_name, input_data):
    """
    Get detailed information about a crop
    """
    crop_info = {
        'Paddy': {
            'description': 'Rice is the staple food crop of Karnataka',
            'optimal_conditions': 'Well-drained, slightly acidic to neutral pH (6.0-7.0)',
            'expected_yield_range': '1500-2500 kg/acre',
            'growing_season': 'Kharif (June-September)',
            'water_requirement': 'High',
            'soil_type': 'Clay loam, silt loam'
        },
        'Maize': {
            'description': 'Maize is an important cereal crop in Karnataka',
            'optimal_conditions': 'Well-drained, fertile soil with good organic matter',
            'expected_yield_range': '1000-2000 kg/acre',
            'growing_season': 'Kharif and Rabi',
            'water_requirement': 'Medium',
            'soil_type': 'Sandy loam, loam'
        },
        'Sugarcane': {
            'description': 'Sugarcane is a major cash crop in Karnataka',
            'optimal_conditions': 'Deep, well-drained soil with good water holding capacity',
            'expected_yield_range': '80000-100000 kg/acre',
            'growing_season': 'Year-round with irrigation',
            'water_requirement': 'Very High',
            'soil_type': 'Clay loam, alluvial'
        },
        'Groundnut': {
            'description': 'Groundnut is an important oilseed crop',
            'optimal_conditions': 'Sandy loam to clay loam with good drainage',
            'expected_yield_range': '800-1200 kg/acre',
            'growing_season': 'Kharif and Rabi',
            'water_requirement': 'Low to Medium',
            'soil_type': 'Sandy loam, red soil'
        },
        'Ragi': {
            'description': 'Finger millet is a nutritious cereal crop',
            'optimal_conditions': 'Well-drained soil with moderate fertility',
            'expected_yield_range': '600-1000 kg/acre',
            'growing_season': 'Kharif and Rabi',
            'water_requirement': 'Low',
            'soil_type': 'Red soil, black soil'
        }
    }
    
    return crop_info.get(crop_name, {
        'description': f'{crop_name} is suitable for your soil and weather conditions',
        'optimal_conditions': 'Well-drained soil with adequate fertility',
        'expected_yield_range': 'Varies by crop and conditions',
        'growing_season': 'Depends on crop type',
        'water_requirement': 'Medium',
        'soil_type': 'Various soil types'
    })

def generate_yield_trend(base_yield):
    """
    Generate yield trend data for charts
    """
    months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']
    trend_data = []
    
    # Generate trend with some variation
    for i in range(len(months)):
        variation = np.random.uniform(-0.1, 0.1)  # ±10% variation
        trend_yield = base_yield * (1 + variation)
        trend_data.append(round(trend_yield, 2))
    
    return {
        'labels': months,
        'data': trend_data
    }

# ===== Authentication API Endpoints =====

@app.route('/api/auth/signup', methods=['POST'])
def api_signup():
    """API endpoint for user registration"""
    try:
        data = request.get_json()
        
        # Validate input
        if not data:
            return jsonify({'success': False, 'error': 'No data provided'}), 400
        
        name = data.get('name', '').strip()
        email = data.get('email', '').strip().lower()
        password = data.get('password', '').strip()
        
        # Validation
        if not name or len(name) < 2:
            return jsonify({'success': False, 'error': 'Name must be at least 2 characters'}), 400
        
        if not email or not re.match(r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$', email):
            return jsonify({'success': False, 'error': 'Invalid email address'}), 400
        
        if not password or len(password) < 6:
            return jsonify({'success': False, 'error': 'Password must be at least 6 characters'}), 400
        
        # Check if user already exists in DB
        existing = find_user_by_email(email)
        if existing is not None:
            return jsonify({'success': False, 'error': 'Email already registered'}), 400

        # Create user with hashed password
        password_hash = hashlib.sha256(password.encode()).hexdigest()
        user_id = create_user(name, email, password_hash, role='user')

        # Create session and log session start + activity
        ensure_session_ids()
        session.permanent = True
        session['user_id'] = user_id
        session['user_email'] = email
        session['user_name'] = name
        session['logged_in'] = True

        log_user_session_start(
            user_id=user_id,
            session_id=session.get('session_id'),
            ip_address=request.remote_addr,
            user_agent=request.headers.get('User-Agent')
        )
        log_user_activity(user_id, 'signup', page='auth', ip_address=request.remote_addr)
        
        return jsonify({
            'success': True,
            'message': 'Account created successfully',
            'user': {
                'name': name,
                'email': email
            }
        }), 201
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/auth/login', methods=['POST'])
def api_login():
    """API endpoint for user login"""
    try:
        data = request.get_json()
        
        # Validate input
        if not data:
            return jsonify({'success': False, 'error': 'No data provided'}), 400
        
        email = data.get('email', '').strip().lower()
        password = data.get('password', '').strip()
        
        if not email or not password:
            return jsonify({'success': False, 'error': 'Email and password are required'}), 400
        
        # Find user in DB
        user = find_user_by_email(email)
        if user is None or not user['is_active']:
            return jsonify({'success': False, 'error': 'Invalid email or password'}), 401

        # Verify password
        password_hash = hashlib.sha256(password.encode()).hexdigest()
        if user['password_hash'] != password_hash:
            return jsonify({'success': False, 'error': 'Invalid email or password'}), 401

        # Create session and log session start + activity
        ensure_session_ids()
        session.permanent = True
        session['user_id'] = user['id']
        session['user_email'] = user['email']
        session['user_name'] = user['name']
        session['logged_in'] = True

        log_user_session_start(
            user_id=user['id'],
            session_id=session.get('session_id'),
            ip_address=request.remote_addr,
            user_agent=request.headers.get('User-Agent')
        )
        log_user_activity(user['id'], 'login', page='auth', ip_address=request.remote_addr)
        
        return jsonify({
            'success': True,
            'message': 'Login successful',
            'user': {
                'name': user['name'],
                'email': user['email'],
                'role': user['role']
            }
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/auth/logout', methods=['POST'])
def api_logout():
    """API endpoint for user logout"""
    try:
        user = get_current_user()
        if user and session.get('session_id'):
            log_user_session_end(session_id=session.get('session_id'), user_id=user['id'])
            log_user_activity(user['id'], 'logout', page='auth', ip_address=request.remote_addr)

        session.clear()
        return jsonify({'success': True, 'message': 'Logged out successfully'}), 200
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/auth/check', methods=['GET'])
def api_check_auth():
    """API endpoint to check authentication status"""
    try:
        user = get_current_user()
        if session.get('logged_in') and user and user['is_active']:
            return jsonify({
                'success': True,
                'authenticated': True,
                'user': {
                    'id': user['id'],
                    'name': user['name'],
                    'email': user['email'],
                    'role': user['role'],
                    'last_login_at': user['last_login_at'],
                    'last_logout_at': user['last_logout_at']
                }
            }), 200
        else:
            return jsonify({
                'success': True,
                'authenticated': False
            }), 200
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/auth/change-password', methods=['POST'])
def api_change_password():
    """API endpoint for changing the current user's password"""
    try:
        guard = require_login_for_api()
        if guard is not None:
            return guard

        data = request.get_json()
        if not data:
            return jsonify({'success': False, 'error': 'No data provided'}), 400

        current_password = data.get('currentPassword', '').strip()
        new_password = data.get('newPassword', '').strip()

        if not current_password or not new_password:
            return jsonify({'success': False, 'error': 'Current and new password are required'}), 400

        if len(new_password) < 6:
            return jsonify({'success': False, 'error': 'New password must be at least 6 characters'}), 400

        user = get_current_user()
        if not user:
            return jsonify({'success': False, 'error': 'User account not found'}), 400

        # Verify current password
        current_hash = hashlib.sha256(current_password.encode()).hexdigest()
        if user['password_hash'] != current_hash:
            return jsonify({'success': False, 'error': 'Current password is incorrect'}), 401

        # Update password in DB
        new_hash = hashlib.sha256(new_password.encode()).hexdigest()
        conn = get_db_connection()
        cur = conn.cursor()
        now = datetime.now().isoformat()
        cur.execute(
            "UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?",
            (new_hash, now, user['id']),
        )
        conn.commit()
        conn.close()

        log_user_activity(user['id'], 'change_password', page='profile', ip_address=request.remote_addr)

        return jsonify({'success': True, 'message': 'Password updated successfully'}), 200

    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/auth/forgot-password', methods=['POST'])
def api_forgot_password():
    try:
        data = request.get_json()
        if not data:
            return jsonify({'success': False, 'error': 'No data provided'}), 400

        email = data.get('email', '').strip().lower()
        if not email:
            return jsonify({'success': False, 'error': 'Email is required'}), 400

        user = find_user_by_email(email)

        if user is not None and user['is_active']:
            token = create_password_reset_token(user['id'])
            reset_url = f"{request.host_url.rstrip('/')}/reset-password?token={token}"
            print(f"[PASSWORD RESET] Reset link for {email}: {reset_url}")

        return jsonify({
            'success': True,
            'message': 'If an account with that email exists, a password reset link has been sent.'
        }), 200

    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/auth/reset-password', methods=['POST'])
def api_reset_password():
    try:
        data = request.get_json()
        if not data:
            return jsonify({'success': False, 'error': 'No data provided'}), 400

        token = data.get('token', '').strip()
        new_password = data.get('newPassword', '').strip()

        if not token or not new_password:
            return jsonify({'success': False, 'error': 'Token and new password are required'}), 400

        if len(new_password) < 6:
            return jsonify({'success': False, 'error': 'New password must be at least 6 characters'}), 400

        reset_record = get_valid_password_reset(token)
        if reset_record is None:
            return jsonify({'success': False, 'error': 'Invalid or expired reset link'}), 400

        user_id = reset_record['user_id'] if isinstance(reset_record, sqlite3.Row) else reset_record[1]

        new_hash = hashlib.sha256(new_password.encode()).hexdigest()
        conn = get_db_connection()
        cur = conn.cursor()
        now = datetime.now().isoformat()
        cur.execute(
            "UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?",
            (new_hash, now, user_id),
        )
        conn.commit()
        conn.close()

        mark_password_reset_used(reset_record['id'] if isinstance(reset_record, sqlite3.Row) else reset_record[0])

        log_user_activity(user_id, 'reset_password', page='auth', ip_address=request.remote_addr)

        return jsonify({'success': True, 'message': 'Password has been reset successfully'}), 200

    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

# ===== Admin Panel Routes =====

def load_admin_data():
    """Load admin data from JSON file"""
    if os.path.exists(ADMIN_FILE):
        try:
            with open(ADMIN_FILE, 'r', encoding='utf-8') as f:
                return json.load(f)
        except:
            return {'profile': {}, 'settings': {}}
    return {'profile': {}, 'settings': {}}

def save_admin_data(data):
    """Save admin data to JSON file"""
    with open(ADMIN_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

@app.route('/admin')
def admin_panel():
    """Serve admin panel HTML"""
    try:
        file_path = os.path.join(os.path.dirname(__file__), 'admin_panel.html')
        if os.path.exists(file_path):
            return send_file(file_path)
        else:
            return "Admin panel not found. Please create admin_panel.html", 404
    except Exception as e:
        return f"Error loading admin panel: {str(e)}", 404

@app.route('/admin_panel.js')
def admin_panel_js():
    """Serve admin panel JavaScript"""
    try:
        file_path = os.path.join(os.path.dirname(__file__), 'admin_panel.js')
        if os.path.exists(file_path):
            return send_file(file_path, mimetype='application/javascript')
        else:
            return "Admin panel JS not found", 404
    except Exception as e:
        return f"Error loading admin panel JS: {str(e)}", 404

@app.route('/admin_panel.html')
def admin_panel_html():
    """Serve admin panel HTML (alternative route)"""
    try:
        file_path = os.path.join(os.path.dirname(__file__), 'admin_panel.html')
        if os.path.exists(file_path):
            return send_file(file_path)
        else:
            return "Admin panel not found", 404
    except Exception as e:
        return f"Error loading admin panel: {str(e)}", 404

@app.route('/api/admin/login', methods=['POST'])
def admin_login():
    """Admin login endpoint"""
    try:
        data = request.get_json()
        username = data.get('username', '')
        password = data.get('password', '')
        
        if username == ADMIN_USERNAME and password == ADMIN_PASSWORD:
            session['admin_logged_in'] = True
            session['admin_username'] = username
            return jsonify({
                'success': True,
                'message': 'Login successful'
            }), 200
        else:
            return jsonify({
                'success': False,
                'error': 'Invalid username or password'
            }), 401
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/admin/logout', methods=['POST'])
def admin_logout():
    """Admin logout endpoint"""
    try:
        session.pop('admin_logged_in', None)
        session.pop('admin_username', None)
        return jsonify({
            'success': True,
            'message': 'Logged out successfully'
        }), 200
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/admin/check', methods=['GET'])
def admin_check():
    """Check admin authentication status"""
    try:
        if session.get('admin_logged_in'):
            return jsonify({
                'success': True,
                'authenticated': True,
                'username': session.get('admin_username')
            }), 200
        else:
            return jsonify({
                'success': True,
                'authenticated': False
            }), 200
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/admin/feedback', methods=['GET'])
def get_all_feedback():
    """Get all feedback entries (admin only)"""
    try:
        if not session.get('admin_logged_in'):
            return jsonify({'error': 'Unauthorized'}), 401
        
        feedback_file = 'feedback.json'
        if os.path.exists(feedback_file):
            with open(feedback_file, 'r', encoding='utf-8') as f:
                feedbacks = json.load(f)
            # Sort by timestamp (newest first)
            feedbacks.sort(key=lambda x: x.get('timestamp', ''), reverse=True)
            return jsonify({
                'success': True,
                'feedbacks': feedbacks,
                'total': len(feedbacks)
            }), 200
        else:
            return jsonify({
                'success': True,
                'feedbacks': [],
                'total': 0
            }), 200
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/admin/feedback/<int:feedback_id>', methods=['PUT'])
def update_feedback_status(feedback_id):
    """Update feedback status (admin only)"""
    try:
        if not session.get('admin_logged_in'):
            return jsonify({'error': 'Unauthorized'}), 401
        
        data = request.get_json()
        new_status = data.get('status', 'read')
        
        feedback_file = 'feedback.json'
        if os.path.exists(feedback_file):
            with open(feedback_file, 'r', encoding='utf-8') as f:
                feedbacks = json.load(f)
            
            # Find and update feedback
            for feedback in feedbacks:
                if feedback.get('id') == feedback_id:
                    feedback['status'] = new_status
                    break
            
            with open(feedback_file, 'w', encoding='utf-8') as f:
                json.dump(feedbacks, f, indent=2, ensure_ascii=False)
            
            return jsonify({
                'success': True,
                'message': 'Feedback status updated'
            }), 200
        else:
            return jsonify({'error': 'Feedback file not found'}), 404
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/admin/feedback/<int:feedback_id>', methods=['DELETE'])
def delete_feedback(feedback_id):
    """Delete feedback entry (admin only)"""
    try:
        if not session.get('admin_logged_in'):
            return jsonify({'error': 'Unauthorized'}), 401
        
        feedback_file = 'feedback.json'
        if os.path.exists(feedback_file):
            with open(feedback_file, 'r', encoding='utf-8') as f:
                feedbacks = json.load(f)
            
            # Remove feedback
            feedbacks = [f for f in feedbacks if f.get('id') != feedback_id]
            
            with open(feedback_file, 'w', encoding='utf-8') as f:
                json.dump(feedbacks, f, indent=2, ensure_ascii=False)
            
            return jsonify({
                'success': True,
                'message': 'Feedback deleted'
            }), 200
        else:
            return jsonify({'error': 'Feedback file not found'}), 404
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/admin/profile', methods=['GET'])
def get_admin_profile():
    """Get admin profile"""
    try:
        if not session.get('admin_logged_in'):
            return jsonify({'error': 'Unauthorized'}), 401
        
        admin_data = load_admin_data()
        profile = admin_data.get('profile', {})
        
        # Default profile if not set
        if not profile:
            profile = {
                'name': 'Admin',
                'email': 'admin@smartcrop.in',
                'phone': '',
                'bio': 'SmartCrop Administrator'
            }
        
        return jsonify({
            'success': True,
            'profile': profile
        }), 200
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/admin/profile', methods=['PUT'])
def update_admin_profile():
    """Update admin profile"""
    try:
        if not session.get('admin_logged_in'):
            return jsonify({'error': 'Unauthorized'}), 401
        
        data = request.get_json()
        admin_data = load_admin_data()
        
        admin_data['profile'] = {
            'name': data.get('name', 'Admin'),
            'email': data.get('email', 'admin@smartcrop.in'),
            'phone': data.get('phone', ''),
            'bio': data.get('bio', 'SmartCrop Administrator'),
            'updated_at': datetime.now().isoformat()
        }
        
        save_admin_data(admin_data)
        
        return jsonify({
            'success': True,
            'message': 'Profile updated successfully',
            'profile': admin_data['profile']
        }), 200
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/admin/stats', methods=['GET'])
def get_admin_stats():
    """Get admin dashboard statistics"""
    try:
        if not session.get('admin_logged_in'):
            return jsonify({'error': 'Unauthorized'}), 401
        
        feedback_file = 'feedback.json'
        total_feedbacks = 0
        new_feedbacks = 0
        read_feedbacks = 0
        avg_rating = 0
        
        if os.path.exists(feedback_file):
            with open(feedback_file, 'r', encoding='utf-8') as f:
                feedbacks = json.load(f)
            
            total_feedbacks = len(feedbacks)
            new_feedbacks = len([f for f in feedbacks if f.get('status') == 'new'])
            read_feedbacks = len([f for f in feedbacks if f.get('status') == 'read'])
            
            # Calculate average rating
            ratings = [f.get('rating') for f in feedbacks if f.get('rating')]
            if ratings:
                avg_rating = sum(int(r) for r in ratings) / len(ratings)
        
        return jsonify({
            'success': True,
            'stats': {
                'total_feedbacks': total_feedbacks,
                'new_feedbacks': new_feedbacks,
                'read_feedbacks': read_feedbacks,
                'replied_feedbacks': total_feedbacks - new_feedbacks - read_feedbacks,
                'average_rating': round(avg_rating, 2)
            }
        }), 200
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/admin/sessions', methods=['GET'])
def get_all_sessions():
    """Get all user sessions (admin only)"""
    try:
        if not session.get('admin_logged_in'):
            return jsonify({'error': 'Unauthorized'}), 401
        
        limit = request.args.get('limit', 100, type=int)
        conn = get_db_connection()
        cur = conn.cursor()
        
        cur.execute("""
            SELECT 
                us.id,
                us.session_id,
                us.user_id,
                us.login_time,
                us.logout_time,
                us.ip_address,
                us.user_agent,
                u.name,
                u.email
            FROM user_sessions us
            JOIN users u ON us.user_id = u.id
            ORDER BY us.login_time DESC
            LIMIT ?
        """, (limit,))
        
        sessions = []
        for row in cur.fetchall():
            sessions.append({
                'id': row[0],
                'session_id': row[1],
                'user_id': row[2],
                'login_time': row[3],
                'logout_time': row[4],
                'ip_address': row[5],
                'user_agent': row[6],
                'name': row[7],
                'email': row[8]
            })
        
        conn.close()
        
        return jsonify({
            'success': True,
            'sessions': sessions,
            'total': len(sessions)
        }), 200
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

# Error Handlers
@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Endpoint not found'}), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({'error': 'Internal server error'}), 500

# Health Check
@app.route('/health')
def health_check():
    """Health check endpoint"""
    status = {
        'status': 'healthy',
        'timestamp': datetime.now().isoformat(),
        'models_loaded': {
            'crop_recommendation': crop_recommendation_model is not None,
            'yield_prediction': yield_prediction_model is not None
        },
        'dataset_loaded': dataset is not None
    }
    return jsonify(status)

if __name__ == '__main__':
    # Create necessary directories
    os.makedirs('static', exist_ok=True)
    os.makedirs('templates', exist_ok=True)
    os.makedirs('models', exist_ok=True)
    
    print("SmartCrop Karnataka Backend Starting...")
    print("Models and data loading status:")
    print(f"   Crop Recommendation Model: {'[OK] Loaded' if crop_recommendation_model else '[NOT FOUND] Not found'}")
    print(f"   Yield Prediction Model: {'[OK] Loaded' if yield_prediction_model else '[NOT FOUND] Not found'}")
    print(f"   Dataset: {'[OK] Loaded' if dataset is not None else '[NOT FOUND] Not found'}")
    print("\nServer starting on http://localhost:5000")
    print("Frontend available at http://localhost:5000")
    print("\n📋 API Endpoints:")
    print("   POST /api/crop-recommendation - Get crop recommendations")
    print("   POST /api/yield-prediction - Predict crop yield")
    print("   POST /api/market-prices - Get market prices (district & crop)")
    print("   POST /api/feedback - Submit feedback")
    print("   POST /api/auth/signup - User registration")
    print("   POST /api/auth/login - User login")
    print("   POST /api/auth/logout - User logout")
    print("   GET  /api/auth/check - Check authentication")
    print("   GET  /api/dataset-stats - Dataset statistics")
    print("   GET  /api/weather - Get weather data")
    print("   GET  /health - Health check")
    print("\n🌐 Pages:")
    print("   / - Dashboard")
    print("   /login - Login page (unified)")
    print("   /signup - Signup page (unified)")
    print("   /admin - Admin panel")
    
    # Run the app
    app.run(debug=True, host='0.0.0.0', port=5000)
