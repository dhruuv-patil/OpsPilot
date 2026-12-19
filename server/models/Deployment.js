import mongoose from 'mongoose';
import { DEPLOYMENT_STATUSES, ENVIRONMENTS } from '../config/constants.js';

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: DEPLOYMENT_STATUSES,
      required: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const deploymentSchema = new mongoose.Schema(
  {
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: [true, 'Service is required'],
    },
    version: {
      type: String,
      required: [true, 'Release version is required'],
      trim: true,
      maxlength: 60,
    },
    environment: {
      type: String,
      enum: ENVIRONMENTS,
      required: [true, 'Environment is required'],
    },
    status: {
      type: String,
      enum: DEPLOYMENT_STATUSES,
      default: 'Pending',
    },
    triggeredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Deployment owner is required'],
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    releaseNotes: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    rollbackOf: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Deployment',
      default: null,
    },
    isSimulated: {
      type: Boolean,
      default: true,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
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

deploymentSchema.index({ serviceId: 1, createdAt: -1 });
deploymentSchema.index({ environment: 1, createdAt: -1 });
deploymentSchema.index({ status: 1 });

export const Deployment = mongoose.model('Deployment', deploymentSchema);
