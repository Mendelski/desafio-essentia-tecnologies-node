import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  ActivityLog,
  ActivityLogDocument,
  ActivityAction,
  ActivityMetadata,
} from '../schemas/activity-log.schema';

export interface CreateActivityLogData {
  task_id: number;
  user_id: number;
  action: ActivityAction;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  metadata: ActivityMetadata;
}

export interface FindActivityLogsParams {
  taskId: number;
  userId: number;
  startDate?: string;
  endDate?: string;
  cursor?: string;
  perPage: number;
}

export interface CursorPaginatedResult {
  data: ActivityLogDocument[];
  nextCursor: string | null;
  prevCursor: string | null;
}

interface CursorData {
  id: string;
  direction: 'next' | 'prev';
}

@Injectable()
export class ActivityLogsRepository {
  constructor(
    @InjectModel(ActivityLog.name)
    private readonly activityLogModel: Model<ActivityLogDocument>,
  ) {}

  async create(data: CreateActivityLogData): Promise<ActivityLogDocument> {
    const activityLog = new this.activityLogModel({
      ...data,
      timestamp: new Date(),
    });
    return await activityLog.save();
  }

  async findByTaskId(
    params: FindActivityLogsParams,
  ): Promise<CursorPaginatedResult> {
    const { taskId, userId, startDate, endDate, cursor, perPage } = params;

    const query: Record<string, unknown> = {
      task_id: taskId,
      user_id: userId,
    };

    // Date filters
    if (startDate || endDate) {
      const timestampFilter: Record<string, Date> = {};
      if (startDate) {
        timestampFilter.$gte = new Date(`${startDate}T00:00:00.000Z`);
      }
      if (endDate) {
        timestampFilter.$lte = new Date(`${endDate}T23:59:59.999Z`);
      }
      query.timestamp = timestampFilter;
    }

    // Cursor pagination - decode cursor to get the _id
    if (cursor) {
      try {
        const decodedCursor = Buffer.from(cursor, 'base64').toString('utf-8');
        const cursorData = JSON.parse(decodedCursor) as CursorData;
        if (cursorData.direction === 'next') {
          query._id = { $lt: new Types.ObjectId(cursorData.id) };
        } else if (cursorData.direction === 'prev') {
          query._id = { $gt: new Types.ObjectId(cursorData.id) };
        }
      } catch {
        // Invalid cursor, ignore
      }
    }

    // Fetch one extra to determine if there are more results
    const results = await this.activityLogModel
      .find(query)
      .sort({ _id: -1 })
      .limit(perPage + 1)
      .exec();

    const hasMore = results.length > perPage;
    const data = hasMore ? results.slice(0, perPage) : results;

    let nextCursor: string | null = null;
    let prevCursor: string | null = null;

    if (data.length > 0) {
      if (hasMore) {
        const lastItem = data[data.length - 1];
        if (lastItem) {
          nextCursor = Buffer.from(
            JSON.stringify({
              id: (lastItem._id as Types.ObjectId).toString(),
              direction: 'next',
            }),
          ).toString('base64');
        }
      }

      if (cursor) {
        const firstItem = data[0];
        if (firstItem) {
          prevCursor = Buffer.from(
            JSON.stringify({
              id: (firstItem._id as Types.ObjectId).toString(),
              direction: 'prev',
            }),
          ).toString('base64');
        }
      }
    }

    return {
      data,
      nextCursor,
      prevCursor,
    };
  }
}


