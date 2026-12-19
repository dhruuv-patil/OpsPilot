import mongoose from 'mongoose';
import { ENVIRONMENTS, SERVICE_STATUSES } from '../config/constants.js';

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
    environment: {
      type: String,
      enum: ENVIRONMENTS,
      required: [true, 'Environment is required'],
      default: 'Development',
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Service owner is required'],
    },
    status: {
      type: String,
      enum: SERVICE_STATUSES,
      default: 'Unknown',
    },
    endpoint: {
      type: String,
      trim: true,
      maxlength: 250,
      default: '',
    },
    repositoryUrl: {
      type: String,
      trim: true,
      maxlength: 250,
      default: '',
    },
    tags: {
      type: [String],
      default: [],
    },
    isDemo: {
      type: Boolean,
      default: false,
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

serviceSchema.index({ owner: 1 });
serviceSchema.index({ status: 1 });
serviceSchema.index({ environment: 1, status: 1 });
serviceSchema.index({ name: 1, environment: 1 }, { unique: true });

export const Service = mongoose.model('Service', serviceSchema);
