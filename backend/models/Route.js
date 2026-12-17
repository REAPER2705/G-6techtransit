const mongoose = require('mongoose');

const routeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    direction: {
      type: String,
      trim: true,
      default: 'to_college'
    },
    isActive: {
      type: Boolean,
      default: true
    },
    bus: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bus',
      default: null
    },
    totalDistanceKm: {
      type: Number,
      default: null
    },
    estimatedDurationMinutes: {
      type: Number,
      default: null
    },
    geojson: {
      type: Object,
      default: null
    },
    stops: [
      {
        name: { type: String, required: true },
        lat: { type: Number, default: null },
        lng: { type: Number, default: null },
        seq: { type: Number, required: true },
        coordinateStatus: { type: String, trim: true, default: '' },
        firstShiftArrival: { type: String, trim: true, default: '' },
        firstShiftStatus: { type: String, trim: true, default: '' },
        secondShiftArrival: { type: String, trim: true, default: '' },
        secondShiftStatus: { type: String, trim: true, default: '' },
        verificationNotes: { type: String, trim: true, default: '' }
      }
    ],
    segStats: [
      {
        avgSec: { type: Number, default: 120 },
        samples: { type: Number, default: 1 }
      }
    ]
  },
  { timestamps: true }
);

module.exports = mongoose.model('Route', routeSchema);
