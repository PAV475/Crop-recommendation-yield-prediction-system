#!/usr/bin/env python
"""
Test script to verify login/signup pages are accessible
"""
import os
import sys

# Add current directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

print("=" * 60)
print("Testing Login/Signup Pages Connection")
print("=" * 60)

# Check if files exist
files_to_check = [
    'login.html',
    'signup.html',
    'login_styles.css',
    'styles_new.css',
    'index_new.html'
]

print("\n📁 Checking if files exist:")
all_exist = True
for file in files_to_check:
    exists = os.path.exists(file)
    status = "✅" if exists else "❌"
    print(f"  {status} {file}")
    if not exists:
        all_exist = False

if not all_exist:
    print("\n❌ Some files are missing!")
    print("Make sure you're running this from the Major_project directory")
    sys.exit(1)

# Test Flask app import
print("\n🔧 Testing Flask app import:")
try:
    from app import app
    print("  ✅ Flask app imported successfully")
    
    # Test routes
    print("\n🌐 Testing routes:")
    with app.test_client() as client:
        routes = [
            ('/', 'Main page'),
            ('/login', 'Login page'),
            ('/signup', 'Signup page'),
            ('/login_styles.css', 'Login CSS'),
            ('/styles_new.css', 'Main CSS')
        ]
        
        for route, name in routes:
            response = client.get(route)
            status = "✅" if response.status_code == 200 else "❌"
            print(f"  {status} {route:25} ({name}) - Status: {response.status_code}")
            if response.status_code != 200:
                print(f"     Error: {response.data.decode()[:100]}")
    
    print("\n" + "=" * 60)
    print("✅ All tests completed!")
    print("\n📝 Next steps:")
    print("  1. Start the server: python app.py")
    print("  2. Open browser: http://localhost:5000/login")
    print("  3. Open browser: http://localhost:5000/signup")
    print("=" * 60)
    
except ImportError as e:
    print(f"  ❌ Error importing app: {e}")
    print("\nMake sure Flask is installed: pip install Flask")
    sys.exit(1)
except Exception as e:
    print(f"  ❌ Error: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)


