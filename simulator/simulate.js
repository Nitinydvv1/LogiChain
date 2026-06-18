import { io } from 'socket.io-client';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Trip from '../src/models/Trip.js';
import { connectDB } from '../src/config/db.js';

dotenv.config();

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5001';
const DRIVER_ID = 'driver_cyber_01';

// Pre-defined GPS Route coordinates [longitude, latitude] in Delhi
const ROUTE_WAYPOINTS = [
  // 1. Heading to Stop 1 (Delhi Mall: [77.1025, 28.7041] | radius: 500m)
  { coords: [77.0800, 28.7200], desc: 'Departing depot - route start' },
  { coords: [77.0900, 28.7120], desc: 'En route to Delhi Mall' },
  { coords: [77.0970, 28.7080], desc: 'Approaching Delhi Mall (outside geofence)' },
  { coords: [77.1020, 28.7045], desc: 'Enters Delhi Mall Geofence (Inside Stop 1)' }, // Arrived Stop 1
  { coords: [77.1025, 28.7041], desc: 'At Delhi Mall stop - unloading cargo' },
  
  // 2. Heading to Stop 2 (Connaught Place: [77.2090, 28.6139] | radius: 300m)
  { coords: [77.1200, 28.6900], desc: 'Departed Delhi Mall stop' }, // Departed Stop 1
  { coords: [77.1500, 28.6600], desc: 'En route to Connaught Place' },
  { coords: [77.1850, 28.6300], desc: 'Approaching Connaught Place' },
  { coords: [77.2088, 28.6138], desc: 'Enters Connaught Place Geofence (Inside Stop 2)' }, // Arrived Stop 2
  
  // 3. Heading to Stop 3 (India Gate: [77.2295, 28.6129] | radius: 400m)
  { coords: [77.2150, 28.6130], desc: 'Departed Connaught Place' }, // Departed Stop 2
  { coords: [77.2220, 28.6125], desc: 'En route to India Gate' },
  { coords: [77.2290, 28.6128], desc: 'Enters India Gate Geofence (Inside Stop 3)' }, // Arrived Stop 3
  
  // 4. Heading to Stop 4 (Red Fort: [77.2410, 28.6562] | radius: 500m)
  { coords: [77.2340, 28.6250], desc: 'Departed India Gate' }, // Departed Stop 3
  { coords: [77.2380, 28.6400], desc: 'En route to Red Fort' },
  { coords: [77.2408, 28.6560], desc: 'Enters Red Fort Geofence (Inside Stop 4)' }, // Arrived Stop 4
  { coords: [77.2450, 28.6700], desc: 'Departed Red Fort stop - moving to end depot' }, // Departed Stop 4 (Trip Completed)
  { coords: [77.2500, 28.6800], desc: 'Arrived at end depot - route completed' }
];

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function startSimulation() {
  console.log('====================================================');
  console.log('       LOGICHAIN GPS TELEMETRY SIMULATOR            ');
  console.log('====================================================');

  // 1. Connect to Database to setup route
  console.log('Connecting to database...');
  await connectDB();

  // Reset any active trip for driver
  await Trip.deleteMany({ driverId: DRIVER_ID });

  // Create a brand new active trip with our stops
  const activeTrip = new Trip({
    driverId: DRIVER_ID,
    status: 'Active',
    polylineRoute: 'mock_delhi_route_polyline',
    stops: [
      {
        stopNumber: 1,
        coordinates: [77.1025, 28.7041],
        address: 'Delhi Mall Stop',
        radiusInMeters: 500,
        status: 'Pending'
      },
      {
        stopNumber: 2,
        coordinates: [77.2090, 28.6139],
        address: 'Connaught Place Stop',
        radiusInMeters: 300,
        status: 'Pending'
      },
      {
        stopNumber: 3,
        coordinates: [77.2295, 28.6129],
        address: 'India Gate Stop',
        radiusInMeters: 400,
        status: 'Pending'
      },
      {
        stopNumber: 4,
        coordinates: [77.2410, 28.6562],
        address: 'Red Fort Stop',
        radiusInMeters: 500,
        status: 'Pending'
      }
    ]
  });

  await activeTrip.save();
  console.log(`✓ Configured Active Trip ${activeTrip._id} for driver "${DRIVER_ID}"`);

  // Close database connection so it doesn't block exit
  await mongoose.connection.close();
  console.log('Database connection closed (setup done).');

  // 2. Connect via Socket.io
  console.log(`Connecting to LogiChain WebSockets at: ${BACKEND_URL}`);
  const socket = io(BACKEND_URL, {
    query: {
      role: 'driver',
      driverId: DRIVER_ID
    }
  });

  socket.on('connect', () => {
    console.log(`✓ WebSocket connected (ID: ${socket.id}) as driver: "${DRIVER_ID}"`);
    runRoutePings(socket, activeTrip._id);
  });

  socket.on('trip_status_update', (data) => {
    console.log(`⚡ [TRIP UPDATE FROM SERVER]: Stop ${data.stopNumber} transitioned to ${data.stopStatus}`);
  });

  socket.on('error', (err) => {
    console.error('WebSocket Error:', err);
  });

  socket.on('disconnect', () => {
    console.log('WebSocket connection closed.');
  });
}

async function runRoutePings(socket, tripId) {
  console.log('\nStarting GPS waypoint broadcasts (every 2 seconds)...');
  
  for (let i = 0; i < ROUTE_WAYPOINTS.length; i++) {
    const waypoint = ROUTE_WAYPOINTS[i];
    console.log(`\n[PING ${i+1}/${ROUTE_WAYPOINTS.length}] Coords: [${waypoint.coords}], Action: ${waypoint.desc}`);
    
    // Emit GPS coordinate update
    socket.emit('driver_ping', {
      driverId: DRIVER_ID,
      coordinates: waypoint.coords,
      tripId: tripId
    });

    await delay(2000);
  }

  console.log('\n====================================================');
  console.log('       SIMULATION ROUTE COMPLETED GRACEFULLY        ');
  console.log('====================================================');
  
  socket.disconnect();
  process.exit(0);
}

startSimulation().catch(err => {
  console.error('Simulation failed to run:', err);
  process.exit(1);
});
