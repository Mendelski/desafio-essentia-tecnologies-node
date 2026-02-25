import {
  Controller,
  Get,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
  Req,
  NotFoundException,
} from '@nestjs/common';
import type { Request } from 'express';
import { ActivityLogsService } from '../services/activity-logs.service';
import { ActivityLogQueryDto } from '../dto/activity-log-query.dto';
import { PaginatedActivityLogsResponseDto } from '../dto/activity-log-response.dto';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { User } from '../../users/entities/user.entity';
import { TasksService } from '../../tasks/services/tasks.service';

@Controller({
  path: 'tasks',
  version: '1',
})
export class ActivityLogsController {
  constructor(
    private readonly activityLogsService: ActivityLogsService,
    private readonly tasksService: TasksService,
  ) {}

  @Get(':id/activity-log')
  @HttpCode(HttpStatus.OK)
  async findByTaskId(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) taskId: number,
    @Query() query: ActivityLogQueryDto,
    @Req() request: Request,
  ): Promise<PaginatedActivityLogsResponseDto> {
    // Verify task exists and belongs to user
    await this.tasksService.findOne(taskId, user.id);

    const basePath = `${request.protocol}://${request.get('host')}/api/v1/tasks/${taskId}/activity-log`;
    return this.activityLogsService.findByTaskId(taskId, user.id, query, basePath);
  }
}

