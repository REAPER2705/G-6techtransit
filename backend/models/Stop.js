const mongoose = require('mongoose');

const stopSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    latitude: {
      type: Number,
      default: null
    },
    longitude: {
      type: Number,
      default: null
    },
    coordinateStatus: {
      type: String,
      trim: true,
      default: ''
    },
    sequence: {
      type: Number,
      required: true
    },
    firstShiftArrival: {
      type: String,
      trim: true,
      default: ''
    },
    firstShiftStatus: {
      type: String,
      trim: true,
      default: ''
    },
    secondShiftArrival: {
      type: String,
      trim: true,
      default: ''
    },
    secondShiftStatus: {
      type: String,
      trim: true,
      default: ''
    },
    verificationNotes: {
      type: String,
      trim: true,
      default: ''
    },
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      required: true
    },
    averageTravelMinutes: {
      type: Number,
      default: 2,
      min: 1
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Stop', stopSchema);
