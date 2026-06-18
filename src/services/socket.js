import { Server } from 'socket.io';
import redisClient from '../config/redis.js';
import Trip from '../models/Trip.js';
import { evaluateGeofence } from './geofence.js';

let io = null;

/**
 * Initializes the Socket.io WebSocket server and configures event listeners.
 * 
 * @param {Object} httpServer - Node.js HTTP server instance
 * @returns {Object} Socket.io server instance
 */
export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: '*', // Allow all origins for simplicity in development; configure properly in prod.
      methods: ['GET', 'POST'],
    },
  });

  console.log('Socket.io server initialized.');

  io.on('connection', (socket) => {
    const { role, driverId } = socket.handshake.query;

    console.log(`Socket connected: ${socket.id} (Role: ${role || 'unknown'}, DriverId: ${driverId || 'none'})`);

    // Assign to rooms based on role/query params
    if (role === 'admin') {
      socket.join('admin');
      console.log(`Socket ${socket.id} joined 'admin' room.`);
    } else if (role === 'driver' && driverId) {
      socket.join(`driver:${driverId}`);
      console.log(`Socket ${socket.id} joined 'driver:${driverId}' room.`);
    }

    // Direct room join request (alternative)
    socket.on('join_room', (roomName) => {
      socket.join(roomName);
      console.log(`Socket ${socket.id} manually joined room: ${roomName}`);
    });

    /**
     * Event: driver_ping
     * Payload: { driverId: string, coordinates: [lng, lat], tripId?: string }
     */
    socket.on('driver_ping', async (data) => {
      try {
        const { driverId, coordinates, tripId } = data;

        // Validation
        if (!driverId || !coordinates || !Array.isArray(coordinates) || coordinates.length !== 2) {
          console.error(`Invalid driver_ping payload received from socket ${socket.id}:`, data);
          return socket.emit('error', { message: 'Invalid payload. Required: driverId, coordinates [lng, lat]' });
        }

        const [lng, lat] = coordinates;
        if (typeof lng !== 'number' || typeof lat !== 'number' || isNaN(lng) || isNaN(lat)) {
          console.error(`Invalid coordinate formats (NaN or not numbers) received:`, coordinates);
          return socket.emit('error', { message: 'Coordinates must be valid numbers' });
        }

        // Coordinates bounds validation (WGS-84 standard limits)
        if (lng < -180 || lng > 180 || lat < -90 || lat > 90) {
          console.error(`Out-of-bounds coordinates received:`, coordinates);
          return socket.emit('error', { message: 'Coordinates out of bounds. Longitude range: [-180, 180], Latitude range: [-90, 90]' });
        }

        console.log(`Driver ping received: Driver ${driverId} at [${lng}, ${lat}]`);

        // 1. Cache the location in Redis with key: driver:location:<driverId>
        const redisKey = `driver:location:${driverId}`;
        const locationPayload = {
          coordinates: [lng, lat],
          timestamp: Date.now(),
        };
        await redisClient.set(redisKey, JSON.stringify(locationPayload));

        // Broadcast the real-time location update to admins
        io.to('admin').emit('location_update', {
          driverId,
          coordinates: [lng, lat],
          tripId: tripId || null,
          timestamp: locationPayload.timestamp,
        });

        // 2. Query active Trip
        let activeTrip = null;
        if (tripId) {
          activeTrip = await Trip.findOne({ _id: tripId, driverId, status: 'Active' });
        } else {
          activeTrip = await Trip.findOne({ driverId, status: 'Active' });
        }

        // 3. Evaluate geofence if there is an active trip
        if (activeTrip) {
          const alert = await evaluateGeofence(activeTrip, coordinates);
          if (alert) {
            console.log(`Geofence boundary crossed! Event: geofence_alert, Stop: ${alert.stopNumber}, Status: ${alert.status}`);
            // 4. Emit geofence_alert to the admin room
            io.to('admin').emit('geofence_alert', alert);
            
            // Also notify the driver room about the stop status change
            io.to(`driver:${driverId}`).emit('trip_status_update', {
              tripId: activeTrip._id,
              status: activeTrip.status,
              stopNumber: alert.stopNumber,
              stopStatus: alert.status,
            });
          }
        }
      } catch (error) {
        console.error(`Error handling driver_ping event on socket ${socket.id}:`, error);
        socket.emit('error', { message: 'Internal server error processing location update' });
      }
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};

/**
 * Returns the initialized Socket.io instance.
 * @returns {Object} Socket.io server instance
 */
export const getIO = () => {
  if (!io) {
    throw new Error('Socket.io is not initialized. Please call initSocket first.');
  }
  return io;
};
