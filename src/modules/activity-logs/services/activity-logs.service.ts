import { Injectable, NotFoundException } from '@nestjs/common';
import { ActivityLogsRepository, CreateActivityLogData } from '../repositories/activity-logs.repository';
import { ActivityLogQueryDto } from '../dto/activity-log-query.dto';
import {
  ActivityLogResponseDto,
  PaginatedActivityLogsResponseDto,
} from '../dto/activity-log-response.dto';
import { ActivityLogDocument, ActivityAction } from '../schemas/activity-log.schema';
import { RequestMetadata } from '../../../common/interfaces/request-metadata.interface';

const PER_PAGE = 15;

@Injectable()
export class ActivityLogsService {
  constructor(private readonly activityLogsRepository: ActivityLogsRepository) {}

  async findByTaskId(
    taskId: number,
    userId: number,
    query: ActivityLogQueryDto,
    basePath: string,
  ): Promise<PaginatedActivityLogsResponseDto> {
    const result = await this.activityLogsRepository.findByTaskId({
      taskId,
      userId,
      startDate: query.start_date,
      endDate: query.end_date,
      cursor: query.cursor,
      perPage: PER_PAGE,
    });

    return this.toCursorPaginatedResponse(result.data, result.nextCursor, result.prevCursor, basePath);
  }

  async logActivity(
    taskId: number,
    userId: number,
    action: ActivityAction,
    before: Record<string, unknown> | null,
    after: Record<string, unknown> | null,
    metadata: RequestMetadata,
  ): Promise<void> {
    try {
      await this.activityLogsRepository.create({
        task_id: taskId,
        user_id: userId,
        action,
        before,
        after,
        metadata,
      });
    } catch (error) {
      // Log error but don't throw - activity logging should not impact main transaction
      console.error('Failed to create activity log:', error);
    }
  }

  private toResponseDto(doc: ActivityLogDocument): ActivityLogResponseDto {
    return {
      id: doc._id.toString(),
      task_id: doc.task_id,
      user_id: doc.user_id,
      action: doc.action,
      before: doc.before,
      after: doc.after,
      timestamp: this.formatDate(doc.timestamp),
      metadata: {
        ip: doc.metadata.ip,
        user_agent: doc.metadata.user_agent,
      },
    };
  }

  private formatDate(date: Date): string {
    return date.toISOString().replace('Z', '000Z').replace(/\.\d{3}000Z$/, '.000000Z');
  }

  private toCursorPaginatedResponse(
    data: ActivityLogDocument[],
    nextCursor: string | null,
    prevCursor: string | null,
    basePath: string,
  ): PaginatedActivityLogsResponseDto {
    const buildUrl = (cursor: string | null): string | null => {
      if (!cursor) return null;
      return `${basePath}?cursor=${cursor}`;
    };

    return {
      data: data.map((doc) => this.toResponseDto(doc)),
      links: {
        first: null,
        last: null,
        prev: buildUrl(prevCursor),
        next: buildUrl(nextCursor),
      },
      meta: {
        path: basePath,
        per_page: PER_PAGE,
        next_cursor: nextCursor,
        prev_cursor: prevCursor,
      },
    };
  }
}

