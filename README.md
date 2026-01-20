# 🌾 SmartCrop Karnataka - Crop Recommendation & Yield Prediction System

A comprehensive web application that helps farmers and agricultural experts in Karnataka choose the best crops and estimate expected yield using geographical location, soil data, and weather conditions.

## 🚀 Features

### ✨ Core Functionality
- **Crop Recommendation**: Get personalized crop suggestions based on soil and weather conditions
- **Yield Prediction**: Predict expected crop yield using advanced machine learning models
- **Data Visualization**: Interactive dashboard with agricultural data and trends
- **User Feedback System**: Allow users to share comments, issues, and suggestions

### 🎨 User Interface
- **Modern Design**: Clean, responsive interface with light green and sky blue accents
- **Dashboard**: Intuitive navigation with quick action cards
- **Interactive Charts**: Real-time data visualization using Chart.js
- **Mobile Responsive**: Works seamlessly on desktop, tablet, and mobile devices

## 🛠️ Technical Stack

### Frontend
- **HTML5 & CSS3**: Modern web standards with custom styling
- **JavaScript**: Interactive functionality and API integration
- **Bootstrap 5**: Responsive design framework
- **Chart.js**: Data visualization and interactive charts
- **Font Awesome**: Modern vector icons

### Backend
- **Flask**: Python web framework
- **Scikit-learn**: Machine learning models
- **Pandas & NumPy**: Data processing and analysis
- **RESTful API**: Clean API endpoints for frontend integration

## 📁 Project Structure

```
SmartCrop-Karnataka/
├── index.html              # Main HTML file
├── styles.css              # Custom CSS styling
├── script.js               # Frontend JavaScript
├── app.py                  # Flask backend application
├── requirements.txt        # Python dependencies
├── README.md              # Project documentation
├── crop_recommedation.py  # ML model training script
├── karnataka_agricultural_dataset.csv  # Agricultural dataset
└── models/                # Trained ML models
    ├── crop_recommender_pipeline.pkl
    └── yield_predictor_pipeline.pkl
```

## 🚀 Getting Started

### Prerequisites
- Python 3.8 or higher
- pip (Python package installer)
- Modern web browser

### Installation

1. **Clone or download the project files**

2. **Install Python dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

3. **Train the ML models** (if not already done):
   ```bash
   python crop_recommedation.py
   ```

4. **Start the Flask backend**:
   ```bash
   python app.py
   ```

5. **Open the web application**:
   - Navigate to `http://localhost:5000` in your browser
   - Or simply open `index.html` in your browser for frontend-only testing

## 🔧 API Endpoints

### Crop Recommendation
```
POST /api/crop-recommendation
```
**Input**: Soil parameters, weather data, location
**Output**: Recommended crops with suitability scores

### Yield Prediction
```
POST /api/yield-prediction
```
**Input**: Crop type, soil parameters, weather data
**Output**: Predicted yield with confidence level

### User Feedback
```
POST /api/feedback
```
**Input**: User feedback data
**Output**: Confirmation of feedback submission

### Dataset Statistics
```
GET /api/dataset-stats
```
**Output**: Dataset statistics and insights

## 📊 Dataset Information

The application uses the Karnataka Agricultural Dataset containing:
- **30+ Districts**: Complete coverage of Karnataka state
- **15+ Crop Types**: Including Paddy, Maize, Sugarcane, Groundnut, etc.
- **Soil Parameters**: NPK levels, pH, organic carbon content
- **Weather Data**: Temperature, humidity, rainfall patterns
- **Yield Data**: Historical yield information for model training

## 🎯 Usage Guide

### 1. Crop Recommendation
1. Navigate to the "Crop Recommendation" page
2. Fill in your soil and weather parameters:
   - District location
   - Soil type and pH value
   - NPK nutrient levels
   - Weather conditions (rainfall, temperature, humidity)
3. Click "Get Recommendation"
4. View recommended crops with suitability scores and expected yields

### 2. Yield Prediction
1. Navigate to the "Yield Prediction" page
2. Select your crop type and location
3. Enter soil and weather parameters
4. Click "Predict Yield"
5. View predicted yield with confidence level and trend charts

### 3. Data Visualization
1. Navigate to the "Data Visualization" page
2. Explore interactive charts showing:
   - Average yield by district
   - Top crops by region
   - Soil nutrient distribution

### 4. User Feedback
1. Navigate to the "Feedback" page
2. Fill out the feedback form with:
   - Your name and email (optional)
   - Feedback category
   - Detailed message
3. Submit your feedback to help improve the system

## 🔬 Machine Learning Models

### Crop Recommendation Model
- **Algorithm**: Random Forest Classifier
- **Features**: NPK levels, pH, organic carbon, temperature, humidity, rainfall
- **Output**: Recommended crop with confidence score

### Yield Prediction Model
- **Algorithm**: Random Forest Regressor
- **Features**: Crop type, soil parameters, weather conditions
- **Output**: Predicted yield with confidence interval

## 🌟 Key Features

### Smart Recommendations
- Uses trained ML models for accurate crop suggestions
- Considers multiple factors: soil, weather, location
- Provides suitability scores and expected yields

### Interactive Dashboard
- Real-time data visualization
- Responsive design for all devices
- Intuitive navigation and user experience

### User Feedback System
- Collects user suggestions and issues
- Helps improve system accuracy
- Builds community engagement

### Data-Driven Insights
- Comprehensive agricultural dataset
- Statistical analysis and trends
- District-wise agricultural patterns

## 🚀 Future Enhancements

- [ ] **Weather API Integration**: Real-time weather data
- [ ] **Mobile App**: Native mobile application
- [ ] **Multi-language Support**: Kannada and other regional languages
- [ ] **Advanced Analytics**: More sophisticated data analysis
- [ ] **User Authentication**: User accounts and personalized recommendations
- [ ] **IoT Integration**: Soil sensor data integration
- [ ] **Market Price Integration**: Crop price predictions

## 🤝 Contributing

We welcome contributions to improve SmartCrop Karnataka! Please feel free to:
- Report bugs and issues
- Suggest new features
- Submit pull requests
- Share feedback and experiences

## 📄 License

This project is open source and available under the MIT License.

## 📞 Support

For support, questions, or feedback:
- Create an issue in the project repository
- Contact the development team
- Use the built-in feedback system

## 🙏 Acknowledgments

- Karnataka Agricultural Department for providing the dataset
- Farmers and agricultural experts for their valuable input
- Open source community for the amazing tools and libraries

---

**© 2025 SmartCrop Karnataka | Empowering Farmers with Data-Driven Insights**
