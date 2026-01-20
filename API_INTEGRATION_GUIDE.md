# API Integration Guide - Real-time Weather & Market Prices

## Overview
This project now integrates real-time weather data and market prices to provide more accurate and profitable crop recommendations.

## Integrated APIs

### 1. Weather API (OpenWeatherMap)
- **API Key**: `7669b9ea829d2f0f7d2f6a84a2993979`
- **Endpoint**: `https://api.openweathermap.org/data/2.5/weather`
- **Features**:
  - Real-time temperature, humidity, pressure
  - Rainfall data (when available)
  - Weather description
  - Wind speed
  - Auto-fills form fields when district is selected

### 2. Market Price API
- **Endpoint**: `https://agmarknet.ceda.ashoka.edu.in/api/v1/market_price`
- **Features**:
  - Real-time crop market prices
  - Profitability calculations
  - Revenue estimation based on predicted yield

## New Features

### Backend (app.py)
1. **Weather Integration** (`get_weather_data()`)
   - Fetches real-time weather for Karnataka districts
   - Maps districts to cities for API calls
   - Returns structured weather data

2. **Market Price Integration** (`get_market_prices()`)
   - Fetches current market prices for crops
   - Handles different API response formats
   - Aggregates prices for crops with multiple entries

3. **Profitability Calculation** (`calculate_profitability()`)
   - Calculates estimated revenue (price × yield)
   - Generates profitability score (0-100)
   - Matches crop names with market price data

4. **New API Endpoints**:
   - `GET /api/weather?district=<district_name>` - Get weather data
   - `GET /api/market-prices` - Get market prices

5. **Enhanced Endpoints**:
   - `POST /api/crop-recommendation` - Now includes profitability and weather data
   - `POST /api/yield-prediction` - Now includes profitability analysis

### Frontend (fixed.html)
1. **Real-time Weather Display**
   - Shows weather data when district is selected
   - Auto-fills temperature, humidity, and rainfall fields
   - Displays current weather conditions

2. **Profitability Display**
   - Shows market price per kg
   - Displays estimated revenue
   - Shows profitability score
   - Displays predicted yield

3. **Enhanced Forms**
   - Added Organic Carbon field (required by ML model)
   - Better error handling
   - Loading states

## Installation & Setup

1. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the Application**:
   ```bash
   python app.py
   ```

3. **Access the Application**:
   - Open browser to `http://localhost:5000`

## Usage

### Getting Crop Recommendations with Real-time Data

1. Navigate to "Crop Recommendation" page
2. Select a district - weather data will be fetched automatically
3. Fill in soil parameters (pH, NPK, Organic Carbon)
4. Weather fields will be auto-filled, but you can adjust them
5. Click "Get Recommendation"
6. View:
   - Recommended crop with suitability score
   - Predicted yield
   - Market price information
   - Estimated revenue
   - Profitability score

### Yield Prediction with Profitability

1. Navigate to "Yield Prediction" page
2. Select crop type and fill in parameters
3. Click "Predict Yield"
4. View:
   - Predicted yield
   - Confidence level
   - Market price analysis
   - Profitability metrics

## API Response Examples

### Weather API Response
```json
{
  "success": true,
  "weather": {
    "temperature": 28.5,
    "humidity": 65,
    "pressure": 1013,
    "rainfall": 0,
    "description": "clear sky",
    "wind_speed": 3.2,
    "feels_like": 30.1,
    "city": "Bangalore",
    "timestamp": "2025-01-XX..."
  }
}
```

### Market Prices API Response
```json
{
  "success": true,
  "market_prices": {
    "Rice": {
      "price": 25.50,
      "min_price": 24.00,
      "max_price": 27.00,
      "count": 5
    }
  },
  "timestamp": "2025-01-XX..."
}
```

### Crop Recommendation with Profitability
```json
{
  "success": true,
  "predicted_crop": "Paddy",
  "confidence": 92.5,
  "predicted_yield": 2200.0,
  "profitability": {
    "market_price_per_kg": 25.50,
    "predicted_yield_kg": 2200.0,
    "estimated_revenue": 56100.0,
    "profitability_score": 56.1
  },
  "weather_data": { ... }
}
```

## District Mapping

The following districts are mapped to cities for weather API:
- Bangalore Urban → Bangalore
- Mysuru → Mysore
- Tumakuru → Tumkur
- And others as defined in `DISTRICT_CITY_MAP`

## Error Handling

- Weather API failures: Falls back to manual input
- Market price API failures: Profitability calculation skipped
- Network errors: Graceful error messages shown to user

## Notes

- Weather API requires valid API key
- Market price API structure may vary - code handles multiple formats
- Profitability calculations are estimates based on current prices
- Real costs (seeds, labor, etc.) are not included in profitability score

## Future Enhancements

- Cache weather data to reduce API calls
- Historical price trends
- Cost analysis for more accurate profitability
- Multiple crop recommendations ranked by profitability
- Price alerts and notifications


