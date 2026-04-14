const Trip = require('../models/Trip');
const { callMLService } = require('../services/mlService');

// POST /api/predict – Call ML and return prediction (no save)
const predictTrip = async (req, res) => {
  try {
    const { speed, distance, fuelUsed, accelerationPattern, idleTime } = req.body;

    if (!speed || !distance || !fuelUsed || !accelerationPattern || idleTime === undefined) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const mlResult = await callMLService({ speed, distance, fuelUsed, accelerationPattern, idleTime });

    res.json({
      success: true,
      prediction: mlResult,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// POST /api/trip – Save trip + prediction
const saveTrip = async (req, res) => {
  try {
    const { speed, distance, fuelUsed, accelerationPattern, idleTime, fuelPrice } = req.body;

    if (!speed || !distance || !fuelUsed || !accelerationPattern || idleTime === undefined) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const mlResult = await callMLService({ speed, distance, fuelUsed, accelerationPattern, idleTime });

    const estimatedCost = fuelPrice ? parseFloat((mlResult.predictedFuel * fuelPrice).toFixed(2)) : 0;

    const trip = new Trip({
      speed,
      distance,
      fuelUsed,
      accelerationPattern,
      idleTime,
      fuelPrice: fuelPrice || 0,
      estimatedCost,
      predictedFuel: mlResult.predictedFuel,
      driverType: mlResult.driverType,
      featureImportance: mlResult.featureImportance,
      confidenceScore: mlResult.confidenceScore,
      recommendations: mlResult.recommendations,
    });

    await trip.save();

    res.status(201).json({
      success: true,
      trip,
      prediction: mlResult,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET /api/trips – Fetch all trips
const getTrips = async (req, res) => {
  try {
    const trips = await Trip.find().sort({ createdAt: -1 }).limit(50);
    res.json({ success: true, trips });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET /api/trips/stats – Aggregate stats
const getTripStats = async (req, res) => {
  try {
    const stats = await Trip.aggregate([
      {
        $group: {
          _id: null,
          avgFuel: { $avg: '$predictedFuel' },
          totalDistance: { $sum: '$distance' },
          avgEcoScore: { $avg: '$ecoScore' },
          totalTrips: { $sum: 1 },
          totalCost: { $sum: '$estimatedCost' },
        },
      },
    ]);

    const driverTypes = await Trip.aggregate([
      { $group: { _id: '$driverType', count: { $sum: 1 } } },
    ]);

    res.json({ success: true, stats: stats[0] || {}, driverTypes });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { predictTrip, saveTrip, getTrips, getTripStats };
