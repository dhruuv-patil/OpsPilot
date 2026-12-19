import mongoose from 'mongoose';
import { EVENT_LEVELS, ENVIRONMENTS } from '../config/constants.js';

const eventSchema = new mongoose.Schema(
  {
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: [true, 'Service is required'],
    },
    level: {
      type: String,
      enum: EVENT_LEVELS,
      required: true,
      default: 'INFO',
    },
    message: {
      type: String,
      required: [true, 'Event message is required'],
      trim: true,
      maxlength: 2000,
    },
    source: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
      default: 'api-ingest',
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    environment: {
      type: String,
      enum: ENVIRONMENTS,
      required: true,
      default: 'Production',
    },
    dataSource: {
      type: String,
      enum: ['ingested', 'simulated-demo', 'system'],
      default: 'ingested',
    },
    ingestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

eventSchema.index({ serviceId: 1, timestamp: -1 });
eventSchema.index({ level: 1, timestamp: -1 });
eventSchema.index({ environment: 1, timestamp: -1 });
eventSchema.index({ timestamp: -1 });

export const Event = mongoose.model('Event', eventSchema);
