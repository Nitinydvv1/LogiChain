import mongoose from 'mongoose';

const StopSchema = new mongoose.Schema({
  stopNumber: {
    type: Number,
    required: true,
  },
  coordinates: {
    type: [Number], // [longitude, latitude]
    required: true,
    validate: {
      validator: function (val) {
        return val.length === 2 && typeof val[0] === 'number' && typeof val[1] === 'number';
      },
      message: 'Coordinates must be an array of two numbers: [longitude, latitude]',
    },
  },
  address: {
    type: String,
    required: true,
  },
  radiusInMeters: {
    type: Number,
    required: true,
    default: 100, // Default 100 meters geofence
  },
  status: {
    type: String,
    enum: ['Pending', 'Arrived', 'Departed'],
    default: 'Pending',
    required: true,
  },
});

const TripSchema = new mongoose.Schema(
  {
    driverId: {
      type: String,
      required: true,
      index: true, // Quick lookup for active trips by driver
    },
    status: {
      type: String,
      enum: ['Pending', 'Active', 'Completed'],
      default: 'Pending',
      required: true,
    },
    polylineRoute: {
      type: String,
      required: true,
    },
    stops: {
      type: [StopSchema],
      required: true,
      validate: {
        validator: function (val) {
          return val.length > 0;
        },
        message: 'A trip must contain at least one stop.',
      },
    },
  },
  {
    timestamps: true,
  }
);

// Method to find the next active stop on this trip
TripSchema.methods.getNextActiveStop = function () {
  if (this.status !== 'Active') return null;
  // Sort stops by stopNumber to ensure correct order
  const sortedStops = [...this.stops].sort((a, b) => a.stopNumber - b.stopNumber);
  // Find the first stop that is not 'Departed'
  return sortedStops.find(stop => stop.status !== 'Departed');
};

const Trip = mongoose.model('Trip', TripSchema);

export default Trip;
export { StopSchema };
