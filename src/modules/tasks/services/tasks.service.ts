import {
  Injectable,
  NotFoundException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import {
  TasksRepository,
  PaginatedResult,
} from '../repositories/tasks.repository';
import { Task, TaskStatus } from '../entities/task.entity';
import { CreateTaskDto } from '../dto/create-task.dto';
import { UpdateTaskDto } from '../dto/update-task.dto';
import {
  TaskResponseDto,
  TaskDataResponseDto,
  PaginatedTasksResponseDto,
  PaginationLink,
} from '../dto/task-response.dto';
import { ActivityLogsService } from '../../activity-logs/services/activity-logs.service';
import { RequestMetadata } from '../../../common/interfaces/request-metadata.interface';

const PER_PAGE = 15;

@Injectable()
export class TasksService {
  constructor(
    private readonly tasksRepository: TasksRepository,
    @Inject(forwardRef(() => ActivityLogsService))
    private readonly activityLogsService: ActivityLogsService,
  ) {}

  private toActivityLogRecord(dto: TaskResponseDto): Record<string, unknown> {
    return { ...dto };
  }

  async findAll(
    userId: number,
    status?: string,
    page: number = 1,
    basePath: string = '/api/v1/tasks',
  ): Promise<PaginatedTasksResponseDto> {
    const taskStatus = status as TaskStatus | undefined;

    const result = await this.tasksRepository.findPaginated({
      userId,
      status: taskStatus,
      page,
      perPage: PER_PAGE,
    });

    return this.toPaginatedResponse(result, basePath, status);
  }

  async findOne(id: number, userId: number): Promise<TaskDataResponseDto> {
    const task = await this.tasksRepository.findById(id, userId);

    if (!task) {
      throw new NotFoundException('Resource not found.');
    }

    return {
      data: this.toResponseDto(task),
    };
  }

  async create(
    userId: number,
    createTaskDto: CreateTaskDto,
    metadata: RequestMetadata,
  ): Promise<TaskDataResponseDto> {
    const task = await this.tasksRepository.create({
      userId,
      title: createTaskDto.title,
      description: createTaskDto.description || null,
      status: createTaskDto.status as TaskStatus,
    });

    // Log activity asynchronously
    void this.activityLogsService.logActivity(
      task.id,
      userId,
      'created',
      null,
      this.toActivityLogRecord(this.toResponseDto(task)),
      metadata,
    );

    return {
      data: this.toResponseDto(task),
    };
  }

  async update(
    id: number,
    userId: number,
    updateTaskDto: UpdateTaskDto,
    metadata: RequestMetadata,
  ): Promise<TaskDataResponseDto> {
    const task = await this.tasksRepository.findById(id, userId);

    if (!task) {
      throw new NotFoundException('Resource not found.');
    }

    // Capture before state
    const beforeState = this.toResponseDto(task);

    if (updateTaskDto.title !== undefined) {
      task.title = updateTaskDto.title;
    }
    if (updateTaskDto.description !== undefined) {
      task.description = updateTaskDto.description;
    }
    if (updateTaskDto.status !== undefined) {
      task.status = updateTaskDto.status as TaskStatus;
    }

    const updatedTask = await this.tasksRepository.update(task);

    // Log activity asynchronously
    void this.activityLogsService.logActivity(
      id,
      userId,
      'updated',
      this.toActivityLogRecord(beforeState),
      this.toActivityLogRecord(this.toResponseDto(updatedTask)),
      metadata,
    );

    return {
      data: this.toResponseDto(updatedTask),
    };
  }

  async delete(
    id: number,
    userId: number,
    metadata: RequestMetadata,
  ): Promise<{ message: string }> {
    const task = await this.tasksRepository.findById(id, userId);

    if (!task) {
      throw new NotFoundException('Resource not found.');
    }

    // Capture before state
    const beforeState = this.toResponseDto(task);

    await this.tasksRepository.softDelete(task);

    // Log activity asynchronously
    void this.activityLogsService.logActivity(
      id,
      userId,
      'deleted',
      this.toActivityLogRecord(beforeState),
      null,
      metadata,
    );

    return {
      message: 'Task deleted successfully.',
    };
  }

  toResponseDto(task: Task): TaskResponseDto {
    return {
      id: task.id,
      user_id: task.userId,
      title: task.title,
      description: task.description,
      status: task.status,
      created_at: this.formatDate(task.createdAt),
      updated_at: this.formatDate(task.updatedAt),
      deleted_at: task.deletedAt ? this.formatDate(task.deletedAt) : null,
    };
  }

  private formatDate(date: Date): string {
    // Convert from 2026-02-25T10:00:00.000Z to 2026-02-25T10:00:00.000000Z
    return date.toISOString().replace('Z', '000Z');
  }

  private toPaginatedResponse(
    result: PaginatedResult<Task>,
    basePath: string,
    status?: string,
  ): PaginatedTasksResponseDto {
    const { data, total, page, perPage } = result;
    const lastPage = Math.ceil(total / perPage) || 1;
    const from = data.length > 0 ? (page - 1) * perPage + 1 : null;
    const to = data.length > 0 ? (page - 1) * perPage + data.length : null;

    const buildUrl = (pageNum: number | null): string | null => {
      if (pageNum === null) return null;
      const params = new URLSearchParams();
      params.set('page', pageNum.toString());
      if (status) params.set('status', status);
      return `${basePath}?${params.toString()}`;
    };

    const links: PaginationLink[] = this.buildPaginationLinks(page, lastPage);

    return {
      data: data.map((task) => this.toResponseDto(task)),
      links: {
        first: buildUrl(1),
        last: buildUrl(lastPage),
        prev: page > 1 ? buildUrl(page - 1) : null,
        next: page < lastPage ? buildUrl(page + 1) : null,
      },
      meta: {
        current_page: page,
        from,
        last_page: lastPage,
        links,
        path: basePath,
        per_page: perPage,
        to,
        total,
      },
    };
  }

  private buildPaginationLinks(
    currentPage: number,
    lastPage: number,
  ): PaginationLink[] {
    const links: PaginationLink[] = [];

    // Previous link
    links.push({
      url: currentPage > 1 ? `?page=${currentPage - 1}` : null,
      label: '&laquo; Previous',
      page: currentPage > 1 ? currentPage - 1 : null,
      active: false,
    });

    // Page number links
    for (let i = 1; i <= lastPage; i++) {
      links.push({
        url: `?page=${i}`,
        label: i.toString(),
        page: i,
        active: i === currentPage,
      });
    }

    // Next link
    links.push({
      url: currentPage < lastPage ? `?page=${currentPage + 1}` : null,
      label: 'Next &raquo;',
      page: currentPage < lastPage ? currentPage + 1 : null,
      active: false,
    });

    return links;
  }
}
