const { geocode, getRoute } = require('../services/routeService.js');

const geocodeAddress = async (req, res) => {
  try {
    const { address } = req.body;
    if (!address) return res.status(400).json({ error: 'Address required' });
    const location = await geocode(address);
    res.json(location);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getOptimizedRoute = async (req, res) => {
  try {
    const { origin, destination } = req.body;
    if (!origin || !destination) return res.status(400).json({ error: 'Origin and destination required' });
    const [start, end] = await Promise.all([geocode(origin), geocode(destination)]);
    const route = await getRoute(start, end);
    res.json(route);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { geocodeAddress, getOptimizedRoute };

