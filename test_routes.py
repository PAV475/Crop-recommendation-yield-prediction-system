#!/usr/bin/env python
"""
Quick test script to verify all routes are working
"""
import requests
import sys

base_url = "http://localhost:5000"

routes_to_test = [
    "/",
    "/login",
    "/signup",
    "/signin",
    "/login_styles.css",
    "/styles_new.css",
    "/script_new.js",
    "/health"
]

print("Testing SmartCrop Routes...")
print("=" * 50)

for route in routes_to_test:
    try:
        response = requests.get(f"{base_url}{route}", timeout=5)
        status = "✅" if response.status_code == 200 else "❌"
        print(f"{status} {route:30} Status: {response.status_code}")
    except requests.exceptions.ConnectionError:
        print(f"❌ {route:30} Server not running!")
        print("\nPlease start the server first:")
        print("  python app.py")
        sys.exit(1)
    except Exception as e:
        print(f"❌ {route:30} Error: {str(e)}")

print("=" * 50)
print("\n✅ All routes tested!")


