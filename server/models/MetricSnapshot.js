import mongoose from 'mongoose';
import { ENVIRONMENTS } from '../config/constants.js';

const metricSnapshotSchema = new mongoose.Schema(
  {
    timestamp: {
      type: Date,
      required: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
    },
    environment: {
      type: String,
      enum: ENVIRONMENTS,
      required: true,
    },
    cpuPercent: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    memoryPercent: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    responseTimeMs: {
      type: Number,
      required: true,
      min: 0,
    },
    availabilityPercent: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    isSimulated: {
      type: Boolean,
      default: true,
      required: true,
    },
    dataSource: {
      type: String,
      default: 'simulated-demo',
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

metricSnapshotSchema.index({ environment: 1, timestamp: 1 });
metricSnapshotSchema.index({ timestamp: -1 });

export const MetricSnapshot = mongoose.model('MetricSnapshot', metricSnapshotSchema);
