const axios = require('axios');

// Load API key ONLY from environment (no fallback for security)
const ORS_API_KEY = process.env.ORS_API_KEY;

if (!ORS_API_KEY) {
  throw new Error("❌ ORS_API_KEY is missing in .env file");
}

const ORS_BASE = 'https://api.openrouteservice.org';

// Axios instance with correct headers (NO Bearer)
const api = axios.create({
  timeout: 10000,
  headers: {
    Authorization: ORS_API_KEY, // ✅ Correct format
    'Content-Type': 'application/json',
  },
});

// 🔹 Retry logic with exponential backoff
const withRetry = async (fn, maxRetries = 2) => {
  for (let i = 0; i <= maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries || !error.response?.status?.toString().startsWith('5')) {
        throw error;
      }
      // Exponential backoff
      await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, i)));
    }
  }
};

// 🔹 Geocode address to lat/lng
const geocode = async (address) => {
  return withRetry(async () => {
    try {
      const { data } = await api.get(`${ORS_BASE}/geocode/search`, {
        params: {
          text: address,
          size: 1,
        },
      });

      if (!data.features || data.features.length === 0) {
        throw new Error('Address not found');
      }

      const [lng, lat] = data.features[0].geometry.coordinates;

      return {
        lat,
        lng,
        display_name: data.features[0].properties.label,
      };
    } catch (error) {
      console.error("❌ Geocode Error:", error.response?.data || error.message);
      throw new Error("Geocoding failed");
    }
  });
};

// 🔹 Get route geometry and metadata
const getRoute = async (start, end) => {
  return withRetry(async () => {
    try {
      const { data } = await api.post(
        `${ORS_BASE}/v2/directions/driving-car/geojson`,
        {
          coordinates: [
            [start.lng, start.lat],
            [end.lng, end.lat],
          ],
        }
      );

      if (!data.features || data.features.length === 0) {
        throw new Error("Routing failed");
      }

      const feature = data.features[0];

      const distanceKm =
        (feature.properties.segments?.[0]?.distance || 0) / 1000;

      const durationMin =
        (feature.properties.segments?.[0]?.duration || 0) / 60;

      const avgSpeed =
        durationMin > 0 ? distanceKm / (durationMin / 60) : 0;

      const geometry = feature.geometry.coordinates;

      return {
        distanceKm,
        durationMin,
        avgSpeed,
        geometry,
      };
    } catch (error) {
      console.error("❌ Route Error:", error.response?.data || error.message);
      throw error;
    }
  });
};

module.exports = { geocode, getRoute };