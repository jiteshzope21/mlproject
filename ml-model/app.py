"""
FuelSense AI – ML Microservice (Flask)
Run: python app.py
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from predict import predict, load_model
import traceback

app = Flask(__name__)
CORS(app)

# Pre-load model on startup
try:
    load_model()
    print("🧠 ML Model pre-loaded successfully")
except FileNotFoundError as e:
    print(f"⚠️  Warning: {e}")
    print("   Run `python train.py` to generate the model first.")


@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'service': 'FuelSense ML Service'})


@app.route('/predict', methods=['POST'])
def predict_route():
    try:
        data = request.get_json()

        required = ['speed', 'distance', 'fuelUsed', 'accelerationPattern', 'idleTime']
        missing = [f for f in required if f not in data]
        if missing:
            return jsonify({'error': f'Missing fields: {missing}'}), 400

        result = predict(
            speed=float(data['speed']),
            distance=float(data['distance']),
            fuel_used=float(data['fuelUsed']),
            acceleration_pattern=str(data['accelerationPattern']),
            idle_time=float(data['idleTime']),
        )

        return jsonify(result)

    except Exception as e:
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500


@app.route('/feature-importance', methods=['GET'])
def feature_importance_route():
    """Return global feature importance from trained model."""
    try:
        from predict import load_model
        bundle = load_model()
        fi = bundle.get('feature_importance', {})
        return jsonify({'featureImportance': fi})
    except Exception as e:
        return jsonify({'error': str(e)}), 500


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=8000, debug=True)
