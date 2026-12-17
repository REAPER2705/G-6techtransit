const mongoose = require('mongoose');

const busSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    numberPlate: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },
    numberPlateStatus: {
      type: String,
      trim: true,
      default: 'timetable_original'
    },
    capacity: {
      type: Number,
      min: 1,
      default: 40
    },
    capacityStatus: {
      type: String,
      trim: true,
      default: ''
    },
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      default: null
    },
    isActive: {
      type: Boolean,
      default: true
    },
    lastKnownLocation: {
      lat: Number,
      lng: Number,
      updatedAt: Date
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Bus', busSchema);
