import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ActivityLogDocument = ActivityLog & Document;

export type ActivityAction = 'created' | 'updated' | 'deleted';

export interface ActivityMetadata {
  ip: string;
  user_agent: string;
}

@Schema({ collection: 'activity_logs', timestamps: false })
export class ActivityLog {
  @Prop({ required: true, type: Number })
  task_id: number;

  @Prop({ required: true, type: Number })
  user_id: number;

  @Prop({ required: true, enum: ['created', 'updated', 'deleted'] })
  action: ActivityAction;

  @Prop({ type: Object, default: null })
  before: Record<string, unknown> | null;

  @Prop({ type: Object, default: null })
  after: Record<string, unknown> | null;

  @Prop({ required: true, type: Date })
  timestamp: Date;

  @Prop({ type: Object, required: true })
  metadata: ActivityMetadata;
}

export const ActivityLogSchema = SchemaFactory.createForClass(ActivityLog);

// Add index for better query performance
ActivityLogSchema.index({ task_id: 1, timestamp: -1 });
ActivityLogSchema.index({ user_id: 1, timestamp: -1 });

