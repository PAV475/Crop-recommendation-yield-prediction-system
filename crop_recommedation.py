# train_and_save_models.py
import os
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.metrics import accuracy_score, r2_score, mean_squared_error
import pickle
import warnings
warnings.filterwarnings('ignore')

# --- 1. Load Dataset ---
print("--- Loading Karnataka Agricultural Dataset ---")
# Use a path relative to this script so it works wherever the project folder is located
DATA_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "karnataka_agricultural_dataset.csv")
df = pd.read_csv(DATA_PATH)
print("Dataset loaded successfully.")

# --- Basic checks ---
print("Initial shape:", df.shape)
print(df.head())

# --- 2. Data Cleaning ---
df = df.dropna().drop_duplicates().reset_index(drop=True)
print("After cleaning shape:", df.shape)

# --- 3. Classification (Crop Recommendation) ---
target_cls = 'Crop'
features_cls = ['N', 'P', 'K', 'pH', 'Organic_Carbon', 'Temperature', 'Humidity', 'Rainfall']
X_cls = df[features_cls]
y_cls = df[target_cls]

preprocessor_cls = ColumnTransformer([
    ('num', StandardScaler(), features_cls)
], remainder='passthrough')

pipeline_cls = Pipeline([
    ('preprocessor', preprocessor_cls),
    ('classifier', RandomForestClassifier(
        n_estimators=150,
        max_depth=15,
        min_samples_leaf=2,
        random_state=42,
        n_jobs=-1
    ))
])

X_train_cls, X_test_cls, y_train_cls, y_test_cls = train_test_split(
    X_cls, y_cls, test_size=0.2, random_state=42, stratify=y_cls
)
pipeline_cls.fit(X_train_cls, y_train_cls)
best_cls_model = pipeline_cls
y_pred_cls = best_cls_model.predict(X_test_cls)
accuracy_cls = accuracy_score(y_test_cls, y_pred_cls)
print(f"Classification accuracy: {accuracy_cls*100:.2f}%")

# --- 4. Regression (Yield Prediction) ---
target_reg = 'Yield'
features_reg = ['N', 'P', 'K', 'pH', 'Organic_Carbon', 'Temperature', 'Humidity', 'Rainfall', 'Crop']
X_reg = df[features_reg]
y_reg = df[target_reg]

numeric_features_reg = ['N', 'P', 'K', 'pH', 'Organic_Carbon', 'Temperature', 'Humidity', 'Rainfall']
categorical_features_reg = ['Crop']

preprocessor_reg = ColumnTransformer([
    ('num', StandardScaler(), numeric_features_reg),
    ('cat', OneHotEncoder(handle_unknown='ignore', sparse_output=False), categorical_features_reg)
], remainder='passthrough')

pipeline_reg = Pipeline([
    ('preprocessor', preprocessor_reg),
    ('regressor', RandomForestRegressor(
        n_estimators=150,
        max_depth=15,
        min_samples_leaf=2,
        random_state=42,
        n_jobs=-1
    ))
])

X_train_reg, X_test_reg, y_train_reg, y_test_reg = train_test_split(
    X_reg, y_reg, test_size=0.2, random_state=42
)
pipeline_reg.fit(X_train_reg, y_train_reg)
best_reg_model = pipeline_reg
y_pred_reg = best_reg_model.predict(X_test_reg)
r2 = r2_score(y_test_reg, y_pred_reg)
rmse = np.sqrt(mean_squared_error(y_test_reg, y_pred_reg))
print(f"Regression R2: {r2:.3f}, RMSE: {rmse:.3f}")

# --- 5. Save models ---
os.makedirs("models", exist_ok=True)
cls_path = os.path.join("models", "crop_recommender_pipeline.pkl")
reg_path = os.path.join("models", "yield_predictor_pipeline.pkl")

with open(cls_path, "wb") as f:
    pickle.dump(best_cls_model, f)
with open(reg_path, "wb") as f:
    pickle.dump(best_reg_model, f)

print(f"Saved classification pipeline to: {cls_path}")
print(f"Saved regression pipeline to: {reg_path}")
