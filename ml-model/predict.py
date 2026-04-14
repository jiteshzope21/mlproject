"""
FuelSense AI – Prediction Module
Loads model bundle and returns structured predictions
"""

import numpy as np
import pickle
import os

MODEL_PATH = os.path.join(os.path.dirname(__file__), 'model', 'fuel_model.pkl')

_model_bundle = None


def load_model():
    global _model_bundle
    if _model_bundle is None:
        if not os.path.exists(MODEL_PATH):
            raise FileNotFoundError(
                f"Model not found at {MODEL_PATH}. Please run `python train.py` first."
            )
        with open(MODEL_PATH, 'rb') as f:
            _model_bundle = pickle.load(f)
        print("✅ Model bundle loaded")
    return _model_bundle


def encode_acceleration(pattern: str) -> int:
    mapping = {'smooth': 0, 'moderate': 1, 'aggressive': 2}
    return mapping.get(pattern.lower(), 1)


def predict(speed: float, distance: float, fuel_used: float, acceleration_pattern: str, idle_time: float) -> dict:
    bundle = load_model()

    reg_model = bundle['regression']
    kmeans = bundle['clustering']
    scaler = bundle['scaler']
    cluster_type_map = bundle['cluster_type_map']
    feature_names = bundle['feature_names']

    accel_encoded = encode_acceleration(acceleration_pattern)
    features = np.array([[speed, distance, accel_encoded, idle_time]])

    # ── Regression prediction
    predicted_fuel = float(reg_model.predict(features)[0])
    predicted_fuel = round(max(predicted_fuel, 0.1), 2)

    # ── Confidence estimate via tree std
    tree_preds = np.array([tree.predict(features)[0] for tree in reg_model.estimators_])
    std_dev = float(np.std(tree_preds))
    confidence_score = round(float(max(0.0, min(1.0, 1.0 - (std_dev / (predicted_fuel + 1e-9))))), 3)

    # ── Clustering (driver type)
    features_scaled = scaler.transform(features)
    cluster_id = int(kmeans.predict(features_scaled)[0])
    driver_type = cluster_type_map.get(cluster_id, 'Efficient Driver')

    # ── Feature importance
    raw_importance = reg_model.feature_importances_
    feature_importance = {
        name: round(float(imp), 4)
        for name, imp in zip(feature_names, raw_importance)
    }

    # ── Recommendations
    recommendations = []
    if acceleration_pattern == 'aggressive':
        recommendations.append("Reduce aggressive acceleration — it contributes up to 22% excess fuel use")
    if speed > 110:
        recommendations.append("High speed detected. Dropping to 90 km/h can cut fuel consumption by 10–15%")
    elif speed > 90:
        recommendations.append("Moderate your speed below 90 km/h for best fuel efficiency")
    if idle_time > 10:
        recommendations.append("Excessive idle time (+10 min). Turn off engine when stationary to save ~8% fuel")
    elif idle_time > 5:
        recommendations.append("Reduce idle time — costs roughly 0.05L per minute")
    if len(recommendations) == 0:
        recommendations.append("Excellent driving profile! Your habits are already fuel-efficient. Keep it up.")

    return {
        "predictedFuel": predicted_fuel,
        "driverType": driver_type,
        "featureImportance": feature_importance,
        "confidenceScore": confidence_score,
        "recommendations": recommendations,
    }


if __name__ == '__main__':
    result = predict(
        speed=95,
        distance=50,
        fuel_used=4.5,
        acceleration_pattern='moderate',
        idle_time=8,
    )
    print("Sample prediction:", result)
