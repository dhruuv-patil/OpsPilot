import mongoose from 'mongoose';
import { RUNBOOK_CATEGORIES } from '../config/constants.js';

const stepSchema = new mongoose.Schema(
  {
    order: {
      type: Number,
      required: true,
      min: 1,
    },
    title: {
      type: String,
      required: [true, 'Step title is required'],
      trim: true,
      maxlength: 140,
    },
    instruction: {
      type: String,
      required: [true, 'Step instruction is required'],
      trim: true,
      maxlength: 2000,
    },
    command: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    expectedOutcome: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  { _id: false }
);

const runbookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Runbook title is required'],
      trim: true,
      minlength: 3,
      maxlength: 140,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: 1000,
    },
    category: {
      type: String,
      enum: RUNBOOK_CATEGORIES,
      default: 'General',
    },
    steps: {
      type: [stepSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one troubleshooting step is required',
      },
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: [true, 'Associated service is required'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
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

runbookSchema.index({ serviceId: 1 });
runbookSchema.index({ category: 1 });
runbookSchema.index({ createdBy: 1 });

export const Runbook = mongoose.model('Runbook', runbookSchema);
