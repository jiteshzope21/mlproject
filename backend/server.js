require('dotenv').config(); // ✅ ALWAYS FIRST

const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB(); // connect to MongoDB

    app.listen(PORT, () => {
      console.log(`🚀 FuelSense Backend running on port ${PORT}`);
      console.log(`🌐 Health check: http://localhost:${PORT}/health`);
    });

  } catch (error) {
    console.error("❌ Server Startup Error:", error.message);
    process.exit(1); // stop server if DB fails
  }
};

startServer();
