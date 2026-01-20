#!/usr/bin/env python
"""
Simple script to run the Flask server
"""
import sys
import os

# Add current directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

try:
    from app import app
    print("=" * 50)
    print("  SmartCrop Karnataka - Starting Server")
    print("=" * 50)
    print("\n✅ All imports successful!")
    print("\n📡 Server will be available at:")
    print("   - Main App: http://localhost:5000")
    print("   - Login: http://localhost:5000/login")
    print("   - Signup: http://localhost:5000/signup")
    print("\n⏹️  Press Ctrl+C to stop the server\n")
    print("-" * 50)
    
    # Run the app
    app.run(debug=True, host='0.0.0.0', port=5000)
    
except ImportError as e:
    print(f"❌ Import Error: {e}")
    print("\nPlease install dependencies:")
    print("  pip install Flask Flask-CORS pandas numpy scikit-learn requests")
    sys.exit(1)
except Exception as e:
    print(f"❌ Error starting server: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)


