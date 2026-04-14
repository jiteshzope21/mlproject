"""
FuelSense AI – ML Training Script
Trains regression (fuel prediction) and clustering (driver classification) models
"""

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, r2_score
import pickle
import os

# ─────────────────────────────────────────────
# 1. GENERATE SYNTHETIC TRAINING DATA
# ─────────────────────────────────────────────
np.random.seed(42)
n_samples = 2000

accel_patterns = np.random.choice(['smooth', 'moderate', 'aggressive'], n_samples, p=[0.4, 0.35, 0.25])
speed = np.random.uniform(20, 150, n_samples)
distance = np.random.uniform(5, 200, n_samples)
idle_time = np.random.uniform(0, 30, n_samples)

# Encode acceleration
accel_map = {'smooth': 0, 'moderate': 1, 'aggressive': 2}
accel_encoded = np.array([accel_map[a] for a in accel_patterns])

# Fuel consumption formula (L/100km equivalent)
base_consumption = 6.0  # L/100km base
fuel_used = (
    (distance / 100) * base_consumption
    + accel_encoded * 1.5
    + (speed - 80).clip(0) * 0.03
    + idle_time * 0.08
    + np.random.normal(0, 0.3, n_samples)
).clip(0.5)

data = pd.DataFrame({
    'speed': speed,
    'distance': distance,
    'accel_encoded': accel_encoded,
    'idle_time': idle_time,
    'fuel_used': fuel_used,
})

print(f"✅ Generated {n_samples} training samples")
print(data.describe())

# ─────────────────────────────────────────────
# 2. REGRESSION MODEL – Fuel Consumption
# ─────────────────────────────────────────────
features = ['speed', 'distance', 'accel_encoded', 'idle_time']
X = data[features]
y = data['fuel_used']

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

reg_model = RandomForestRegressor(n_estimators=100, max_depth=10, random_state=42)
reg_model.fit(X_train, y_train)

y_pred = reg_model.predict(X_test)
mse = mean_squared_error(y_test, y_pred)
r2 = r2_score(y_test, y_pred)

print(f"\n📊 Regression Model Performance:")
print(f"   MSE  : {mse:.4f}")
print(f"   R²   : {r2:.4f}")
print(f"   RMSE : {np.sqrt(mse):.4f}")

feature_importance = dict(zip(features, reg_model.feature_importances_.tolist()))
print(f"\n🔍 Feature Importance: {feature_importance}")

# ─────────────────────────────────────────────
# 3. CLUSTERING MODEL – Driver Classification
# ─────────────────────────────────────────────
scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)

kmeans = KMeans(n_clusters=4, random_state=42, n_init=10)
kmeans.fit(X_scaled)

cluster_labels = kmeans.labels_
cluster_centers = kmeans.cluster_centers_

# Map clusters to driver types
cluster_means = data.copy()
cluster_means['cluster'] = cluster_labels
cluster_summary = cluster_means.groupby('cluster')[['speed', 'accel_encoded', 'idle_time', 'fuel_used']].mean()
print(f"\n🚗 Cluster Summary:\n{cluster_summary}")

# Assign human-readable labels based on cluster characteristics
def assign_driver_type(center):
    speed_val, dist_val, accel_val, idle_val = center
    if accel_val > 0.5:
        return 'Aggressive Driver'
    elif idle_val > 0.5:
        return 'Idle-heavy Driver'
    elif speed_val < -0.3:
        return 'Smooth Driver'
    else:
        return 'Efficient Driver'

cluster_type_map = {i: assign_driver_type(c) for i, c in enumerate(cluster_centers)}
print(f"\n🏷️ Cluster → Driver Type Map: {cluster_type_map}")

# ─────────────────────────────────────────────
# 4. SAVE MODELS
# ─────────────────────────────────────────────
os.makedirs('model', exist_ok=True)

model_bundle = {
    'regression': reg_model,
    'clustering': kmeans,
    'scaler': scaler,
    'feature_names': features,
    'cluster_type_map': cluster_type_map,
    'feature_importance': feature_importance,
    'metrics': {'mse': mse, 'r2': r2},
}

with open('model/fuel_model.pkl', 'wb') as f:
    pickle.dump(model_bundle, f)

print("\n✅ Model bundle saved to model/fuel_model.pkl")
print("🎉 Training complete!")
