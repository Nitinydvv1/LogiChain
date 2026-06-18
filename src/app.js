import express from 'express';
import Trip from './models/Trip.js';

const app = express();

// Middleware
app.use(express.json());

// CORS configuration (basic setup, can be adjusted)
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'UP', timestamp: new Date() });
});

// API Routes
// 1. Create a new Trip (useful for testing & route configuration)
app.post('/api/trips', async (req, res) => {
  try {
    const { driverId, status, polylineRoute, stops } = req.body;

    const newTrip = new Trip({
      driverId,
      status,
      polylineRoute,
      stops,
    });

    await newTrip.save();
    res.status(201).json({ success: true, trip: newTrip });
  } catch (error) {
    console.error('Error creating trip:', error);
    res.status(400).json({ success: false, error: error.message });
  }
});

// 2. Fetch all Trips
app.get('/api/trips', async (req, res) => {
  try {
    const trips = await Trip.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: trips.length, trips });
  } catch (error) {
    console.error('Error fetching trips:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 3. Fetch active Trip for a driver
app.get('/api/trips/active/:driverId', async (req, res) => {
  try {
    const { driverId } = req.params;
    const trip = await Trip.findOne({ driverId, status: 'Active' });
    if (!trip) {
      return res.status(404).json({ success: false, message: 'No active trip found for driver' });
    }
    res.status(200).json({ success: true, trip });
  } catch (error) {
    console.error('Error fetching active trip:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 4. Force update trip status
app.patch('/api/trips/:tripId/status', async (req, res) => {
  try {
    const { tripId } = req.params;
    const { status } = req.body;
    
    if (!['Pending', 'Active', 'Completed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid trip status' });
    }

    const trip = await Trip.findByIdAndUpdate(tripId, { status }, { new: true });
    if (!trip) {
      return res.status(404).json({ success: false, message: 'Trip not found' });
    }

    res.status(200).json({ success: true, trip });
  } catch (error) {
    console.error('Error updating trip status:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default app;
