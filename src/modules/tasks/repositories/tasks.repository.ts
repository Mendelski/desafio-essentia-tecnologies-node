import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere } from 'typeorm';
import { Task, TaskStatus } from '../entities/task.entity';

export interface FindTasksOptions {
  userId: number;
  status?: TaskStatus;
  page: number;
  perPage: number;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  perPage: number;
}

@Injectable()
export class TasksRepository {
  constructor(
    @InjectRepository(Task)
    private readonly repository: Repository<Task>,
  ) {}

  async findById(id: number, userId: number): Promise<Task | null> {
    return this.repository.findOne({
      where: { id, userId },
    });
  }

  async findPaginated(options: FindTasksOptions): Promise<PaginatedResult<Task>> {
    const { userId, status, page, perPage } = options;

    const where: FindOptionsWhere<Task> = { userId };
    if (status) {
      where.status = status;
    }

    const [data, total] = await this.repository.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: (page - 1) * perPage,
      take: perPage,
    });

    return {
      data,
      total,
      page,
      perPage,
    };
  }

  async create(taskData: Partial<Task>): Promise<Task> {
    const task = this.repository.create(taskData);
    return this.repository.save(task);
  }

  async update(task: Task): Promise<Task> {
    return this.repository.save(task);
  }

  async softDelete(task: Task): Promise<Task> {
    return this.repository.softRemove(task);
  }
}

