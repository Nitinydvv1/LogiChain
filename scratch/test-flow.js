import http from 'http';
import mongoose from 'mongoose';
import { io as ioClient } from 'socket.io-client';
import app from '../src/app.js';
import { initSocket } from '../src/services/socket.js';
import redisClient, { connectRedis } from '../src/config/redis.js';
import { connectDB } from '../src/config/db.js';
import Trip from '../src/models/Trip.js';
import { calculateDistanceInMeters } from '../src/services/geofence.js';

const TEST_PORT = 5055;
const DRIVER_ID = 'test_driver_99';

// Stop 1 coordinates: Delhi Mall [77.1025, 28.7041]
const STOP_COORD_1 = [77.1025, 28.7041];
// Stop 2 coordinates: Connaught Place [77.2090, 28.6139]
const STOP_COORD_2 = [77.2090, 28.6139];

// Out of bounds coordinates (approx 6 km away from Stop 1)
const FAR_FROM_STOP_1 = [77.1500, 28.7500];
// Within Stop 1 radius (approx 15 meters away)
const CLOSE_TO_STOP_1 = [77.1026, 28.7042];

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function runTests() {
  console.log('--- STARTING INTEGRATION TEST FLOW ---');

  // 1. Setup DB & Redis Connections
  await connectDB();
  await connectRedis();

  // Clean old test data
  await Trip.deleteMany({ driverId: DRIVER_ID });
  await redisClient.del(`driver:location:${DRIVER_ID}`);

  // Create active trip
  const trip = new Trip({
    driverId: DRIVER_ID,
    status: 'Active',
    polylineRoute: 'mock_polyline_route_data',
    stops: [
      {
        stopNumber: 1,
        coordinates: STOP_COORD_1,
        address: 'Delhi Mall stop',
        radiusInMeters: 500,
        status: 'Pending',
      },
      {
        stopNumber: 2,
        coordinates: STOP_COORD_2,
        address: 'Connaught Place stop',
        radiusInMeters: 300,
        status: 'Pending',
      },
    ],
  });
  await trip.save();
  console.log(`Created test active trip in database: ${trip._id}`);

  // 2. Start Test server
  const server = http.createServer(app);
  initSocket(server);

  server.listen(TEST_PORT, () => {
    console.log(`Test server listening on port ${TEST_PORT}`);
  });

  // 3. Connect clients
  console.log('Connecting test clients...');
  const adminClient = ioClient(`http://localhost:${TEST_PORT}`, {
    query: { role: 'admin' },
  });

  const driverClient = ioClient(`http://localhost:${TEST_PORT}`, {
    query: { role: 'driver', driverId: DRIVER_ID },
  });

  // Track alerts received
  const alertsReceived = [];
  adminClient.on('geofence_alert', (data) => {
    console.log(`[ALERT RECEIVED BY ADMIN]: Stop ${data.stopNumber} transitioned to status: ${data.status}`);
    alertsReceived.push(data);
  });

  adminClient.on('location_update', (data) => {
    console.log(`[LOCATION RECEIVED BY ADMIN]: Driver ${data.driverId} coordinates: ${JSON.stringify(data.coordinates)}`);
  });

  await delay(1000); // Wait for socket connection setup

  try {
    // Test 1: Location Ping Far Away from Stop 1
    console.log('\n--- TEST 1: Driver pings FAR from Stop 1 ---');
    console.log('Distance: ' + calculateDistanceInMeters(FAR_FROM_STOP_1, STOP_COORD_1).toFixed(2) + 'm');
    driverClient.emit('driver_ping', {
      driverId: DRIVER_ID,
      coordinates: FAR_FROM_STOP_1,
      tripId: trip._id,
    });

    await delay(1000);

    // Verify Redis Location Caching
    const redisLocRaw = await redisClient.get(`driver:location:${DRIVER_ID}`);
    const redisLoc = JSON.parse(redisLocRaw);
    if (redisLoc && redisLoc.coordinates[0] === FAR_FROM_STOP_1[0]) {
      console.log('✓ Redis location caching verified successfully.');
    } else {
      throw new Error('Redis location cache mismatch or not found.');
    }

    if (alertsReceived.length === 0) {
      console.log('✓ No alert triggered (as expected, since driver is far).');
    } else {
      throw new Error('Unexpected alert triggered when driver is far away.');
    }

    // Test 2: Driver moves close to Stop 1 (Within 500m radius)
    console.log('\n--- TEST 2: Driver moves WITHIN Stop 1 radius ---');
    console.log('Distance: ' + calculateDistanceInMeters(CLOSE_TO_STOP_1, STOP_COORD_1).toFixed(2) + 'm');
    driverClient.emit('driver_ping', {
      driverId: DRIVER_ID,
      coordinates: CLOSE_TO_STOP_1,
      tripId: trip._id,
    });

    await delay(1500);

    // Verify alert triggered
    const arriveAlert = alertsReceived.find((a) => a.status === 'Arrived' && a.stopNumber === 1);
    if (arriveAlert) {
      console.log('✓ Geofence transition to "Arrived" verified successfully.');
    } else {
      throw new Error('Transition alert "Arrived" was not triggered.');
    }

    // Check DB status updated to Arrived
    const updatedTrip1 = await Trip.findById(trip._id);
    if (updatedTrip1.stops[0].status === 'Arrived') {
      console.log('✓ MongoDB Stop status updated to "Arrived" successfully.');
    } else {
      throw new Error('MongoDB stop status not updated to "Arrived".');
    }

    // Test 3: Driver departs Stop 1 (Moves far away)
    console.log('\n--- TEST 3: Driver DEPARTS Stop 1 (Moves far away) ---');
    console.log('Distance: ' + calculateDistanceInMeters(FAR_FROM_STOP_1, STOP_COORD_1).toFixed(2) + 'm');
    driverClient.emit('driver_ping', {
      driverId: DRIVER_ID,
      coordinates: FAR_FROM_STOP_1,
      tripId: trip._id,
    });

    await delay(1500);

    // Verify departure alert triggered
    const departAlert = alertsReceived.find((a) => a.status === 'Departed' && a.stopNumber === 1);
    if (departAlert) {
      console.log('✓ Geofence transition to "Departed" verified successfully.');
    } else {
      throw new Error('Transition alert "Departed" was not triggered.');
    }

    // Check DB status updated to Departed
    const updatedTrip2 = await Trip.findById(trip._id);
    if (updatedTrip2.stops[0].status === 'Departed') {
      console.log('✓ MongoDB Stop status updated to "Departed" successfully.');
    } else {
      throw new Error('MongoDB stop status not updated to "Departed".');
    }

    console.log('\n--- ALL INTEGRATION TESTS PASSED SUCCESSFULLY! ---');
  } catch (error) {
    console.error('\n❌ TEST SUITE FAILED:', error.message);
  } finally {
    // Cleanup
    console.log('Cleaning connections & shutting down server...');
    adminClient.disconnect();
    driverClient.disconnect();
    server.close();
    await redisClient.quit();
    await mongoose.connection.close();
    console.log('Shutdown complete.');
    process.exit(0);
  }
}

runTests();
