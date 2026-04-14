const axios = require('axios');

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';

const callMLService = async (tripData) => {
  try {
    const response = await axios.post(`${ML_SERVICE_URL}/predict`, {
      speed: tripData.speed,
      distance: tripData.distance,
      fuelUsed: tripData.fuelUsed,
      accelerationPattern: tripData.accelerationPattern,
      idleTime: tripData.idleTime,
    });
    return response.data;
  } catch (error) {
    console.error('ML Service Error:', error.message);
    // Fallback mock response if ML service is unavailable
    return generateMockPrediction(tripData);
  }
};

const generateMockPrediction = (data) => {
  const accelMultiplier =
    data.accelerationPattern === 'aggressive' ? 1.25 :
    data.accelerationPattern === 'moderate' ? 1.1 : 1.0;

  const idlePenalty = data.idleTime * 0.05;
  const speedFactor = data.speed > 100 ? 1.2 : data.speed > 80 ? 1.1 : 1.0;
  const predicted = parseFloat(
    ((data.distance / 100) * 8 * accelMultiplier * speedFactor + idlePenalty).toFixed(2)
  );

  let driverType = 'Efficient Driver';
  if (data.accelerationPattern === 'aggressive') driverType = 'Aggressive Driver';
  else if (data.idleTime > 10) driverType = 'Idle-heavy Driver';
  else if (data.accelerationPattern === 'smooth') driverType = 'Smooth Driver';

  const featureImportance = {
    speed: 0.32,
    distance: 0.28,
    accelerationPattern: 0.22,
    idleTime: 0.18,
  };

  const recommendations = [];
  if (data.accelerationPattern === 'aggressive') {
    recommendations.push('Reduce aggressive acceleration to save up to 15% fuel');
  }
  if (data.speed > 100) {
    recommendations.push('Maintain speeds below 90 km/h for optimal fuel efficiency');
  }
  if (data.idleTime > 5) {
    recommendations.push('Minimize idling time — turn off engine when stopped for more than 1 minute');
  }
  if (recommendations.length === 0) {
    recommendations.push('Excellent driving! Keep maintaining these habits for peak efficiency');
  }

  return {
    predictedFuel: predicted,
    driverType,
    featureImportance,
    confidenceScore: 0.87,
    recommendations,
  };
};

module.exports = { callMLService };
