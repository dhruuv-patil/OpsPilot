import mongoose from 'mongoose';
import { INCIDENT_SEVERITIES, INCIDENT_STATUSES, ENVIRONMENTS } from '../config/constants.js';

const investigationNoteSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    authorName: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const statusTimelineSchema = new mongoose.Schema(
  {
    fromStatus: {
      type: String,
      default: null,
    },
    toStatus: {
      type: String,
      enum: INCIDENT_STATUSES,
      required: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    changedByName: {
      type: String,
      required: true,
      trim: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      minlength: 3,
      maxlength: 140,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: 3000,
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: [true, 'Associated service is required'],
    },
    environment: {
      type: String,
      enum: ENVIRONMENTS,
      required: true,
      default: 'Production',
    },
    severity: {
      type: String,
      enum: INCIDENT_SEVERITIES,
      required: true,
      default: 'Medium',
    },
    status: {
      type: String,
      enum: INCIDENT_STATUSES,
      default: 'Open',
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    investigationNotes: {
      type: [investigationNoteSchema],
      default: [],
    },
    timeline: {
      type: [statusTimelineSchema],
      default: [],
    },
    resolution: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: '',
    },
    linkedRunbooks: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Runbook',
      },
    ],
    resolvedAt: {
      type: Date,
      default: null,
    },
    closedAt: {
      type: Date,
      default: null,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

incidentSchema.virtual('durationMs').get(function getDuration() {
  const end = this.resolvedAt || this.closedAt || new Date();
  return Math.max(0, end.getTime() - this.createdAt.getTime());
});

incidentSchema.virtual('resolutionTimeMs').get(function getResolutionTime() {
  if (!this.resolvedAt) return null;
  return Math.max(0, this.resolvedAt.getTime() - this.createdAt.getTime());
});

incidentSchema.index({ status: 1, severity: 1 });
incidentSchema.index({ serviceId: 1, createdAt: -1 });
incidentSchema.index({ environment: 1, status: 1 });

export const Incident = mongoose.model('Incident', incidentSchema);
