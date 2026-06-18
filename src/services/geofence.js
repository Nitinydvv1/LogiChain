import { point, distance } from '@turf/turf';
import Trip from '../models/Trip.js';

/**
 * Calculates the geodesic distance between two points in meters.
 * @param {Array<number>} coord1 - Coordinates of first point [longitude, latitude]
 * @param {Array<number>} coord2 - Coordinates of second point [longitude, latitude]
 * @returns {number} Distance in meters
 */
export const calculateDistanceInMeters = (coord1, coord2) => {
  const p1 = point(coord1);
  const p2 = point(coord2);
  const distKm = distance(p1, p2, { units: 'kilometers' });
  return distKm * 1000;
};

/**
 * Evaluates the driver's position against the current active stop in a trip.
 * Uses atomic MongoDB operations (findOneAndUpdate) to prevent concurrency version collisions
 * and guarantee that each geofence transition triggers exactly once.
 * 
 * @param {Object} trip - Current fetched Mongoose Trip document
 * @param {Array<number>} driverCoordinates - Current coordinates of driver [longitude, latitude]
 * @returns {Promise<Object|null>} Geofence alert details if an atomic transition succeeded, or null
 */
export const evaluateGeofence = async (trip, driverCoordinates) => {
  const activeStop = trip.getNextActiveStop();
  if (!activeStop) {
    return null;
  }

  const distMeters = calculateDistanceInMeters(driverCoordinates, activeStop.coordinates);
  
  // 1. Pending -> Arrived transition
  if (activeStop.status === 'Pending' && distMeters <= activeStop.radiusInMeters) {
    // Atomic update: only transition if current stop status is 'Pending'
    const updatedTrip = await Trip.findOneAndUpdate(
      {
        _id: trip._id,
        status: 'Active',
        'stops.stopNumber': activeStop.stopNumber,
        'stops.status': 'Pending'
      },
      {
        $set: { 'stops.$.status': 'Arrived' }
      },
      {
        new: true // Return updated document to read new status
      }
    );

    if (updatedTrip) {
      const updatedStop = updatedTrip.stops.find(s => s.stopNumber === activeStop.stopNumber);
      return {
        tripId: updatedTrip._id,
        driverId: updatedTrip.driverId,
        stopNumber: activeStop.stopNumber,
        address: activeStop.address,
        status: updatedStop.status, // 'Arrived'
        distance: distMeters,
        tripStatus: updatedTrip.status,
        timestamp: new Date(),
      };
    }
  }

  // 2. Arrived -> Departed transition
  if (activeStop.status === 'Arrived' && distMeters > activeStop.radiusInMeters) {
    // Determine if this is the last stop on this trip
    const sortedStops = [...trip.stops].sort((a, b) => a.stopNumber - b.stopNumber);
    const isLastStop = activeStop.stopNumber === sortedStops[sortedStops.length - 1].stopNumber;

    const updateOperations = {
      $set: { 'stops.$.status': 'Departed' }
    };

    if (isLastStop) {
      updateOperations.$set.status = 'Completed';
    }

    // Atomic update: only transition if current stop status is 'Arrived'
    const updatedTrip = await Trip.findOneAndUpdate(
      {
        _id: trip._id,
        status: 'Active',
        'stops.stopNumber': activeStop.stopNumber,
        'stops.status': 'Arrived'
      },
      updateOperations,
      {
        new: true
      }
    );

    if (updatedTrip) {
      const updatedStop = updatedTrip.stops.find(s => s.stopNumber === activeStop.stopNumber);
      return {
        tripId: updatedTrip._id,
        driverId: updatedTrip.driverId,
        stopNumber: activeStop.stopNumber,
        address: activeStop.address,
        status: updatedStop.status, // 'Departed'
        distance: distMeters,
        tripStatus: updatedTrip.status,
        timestamp: new Date(),
      };
    }
  }

  return null;
};
