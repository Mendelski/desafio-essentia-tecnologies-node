/* eslint-disable @typescript-eslint/unbound-method */
import { Test, TestingModule } from '@nestjs/testing';
import { TasksService } from './tasks.service';
import { TasksRepository } from '../repositories/tasks.repository';
import { Task, TaskStatus } from '../entities/task.entity';
import { NotFoundException } from '@nestjs/common';
import { CreateTaskDto } from '../dto/create-task.dto';
import { UpdateTaskDto } from '../dto/update-task.dto';
import { User } from '../../users/entities/user.entity';
import { ActivityLogsService } from '../../activity-logs/services/activity-logs.service';
import { RequestMetadata } from '../../../common/interfaces/request-metadata.interface';

describe('TasksService', () => {
  let service: TasksService;
  let repository: jest.Mocked<TasksRepository>;

  const mockMetadata: RequestMetadata = {
    ip: '127.0.0.1',
    user_agent: 'Jest Test Agent',
  };

  const mockUser: User = {
    id: 1,
    name: 'Test User',
    email: 'test@example.com',
    password: 'hashed',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockTask: Task = {
    id: 1,
    userId: 1,
    title: 'Test Task',
    description: 'Test Description',
    status: TaskStatus.PENDING,
    createdAt: new Date('2026-02-25T10:00:00.000Z'),
    updatedAt: new Date('2026-02-25T10:00:00.000Z'),
    deletedAt: null,
    user: mockUser,
  };

  const mockRepository = {
    findById: jest.fn(),
    findPaginated: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
  };

  const mockActivityLogsService = {
    logActivity: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        {
          provide: TasksRepository,
          useValue: mockRepository,
        },
        {
          provide: ActivityLogsService,
          useValue: mockActivityLogsService,
        },
      ],
    }).compile();

    service = module.get<TasksService>(TasksService);
    repository = module.get(TasksRepository);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return paginated tasks', async () => {
      const paginatedResult = {
        data: [mockTask],
        total: 1,
        page: 1,
        perPage: 15,
      };
      repository.findPaginated.mockResolvedValue(paginatedResult);

      const result = await service.findAll(1, undefined, 1, '/api/v1/tasks');

      expect(repository.findPaginated).toHaveBeenCalledWith({
        userId: 1,
        status: undefined,
        page: 1,
        perPage: 15,
      });
      expect(result.data).toHaveLength(1);
      expect(result.data[0].id).toBe(1);
      expect(result.meta.current_page).toBe(1);
      expect(result.meta.total).toBe(1);
    });

    it('should filter by status', async () => {
      const paginatedResult = {
        data: [mockTask],
        total: 1,
        page: 1,
        perPage: 15,
      };
      repository.findPaginated.mockResolvedValue(paginatedResult);

      await service.findAll(1, 'pending', 1, '/api/v1/tasks');

      expect(repository.findPaginated).toHaveBeenCalledWith({
        userId: 1,
        status: 'pending',
        page: 1,
        perPage: 15,
      });
    });

    it('should return empty data when no tasks', async () => {
      repository.findPaginated.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        perPage: 15,
      });

      const result = await service.findAll(1, undefined, 1, '/api/v1/tasks');

      expect(result.data).toHaveLength(0);
      expect(result.meta.total).toBe(0);
      expect(result.meta.from).toBeNull();
      expect(result.meta.to).toBeNull();
    });
  });

  describe('findOne', () => {
    it('should return a task', async () => {
      repository.findById.mockResolvedValue(mockTask);

      const result = await service.findOne(1, 1);

      expect(repository.findById).toHaveBeenCalledWith(1, 1);
      expect(result.data.id).toBe(1);
      expect(result.data.title).toBe('Test Task');
    });

    it('should throw NotFoundException when task not found', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.findOne(999, 1)).rejects.toThrow(NotFoundException);
    });

    it('should not return task of another user', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.findOne(1, 2)).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('should create a task', async () => {
      const createDto: CreateTaskDto = {
        title: 'New Task',
        description: 'New Description',
        status: 'pending',
      };
      repository.create.mockResolvedValue({
        ...mockTask,
        title: createDto.title,
        description: createDto.description ?? null,
      });

      const result = await service.create(1, createDto, mockMetadata);

      expect(repository.create).toHaveBeenCalledWith({
        userId: 1,
        title: 'New Task',
        description: 'New Description',
        status: 'pending',
      });
      expect(result.data.title).toBe('New Task');
    });

    it('should create a task with null description', async () => {
      const createDto: CreateTaskDto = {
        title: 'New Task',
        status: 'pending',
      };
      repository.create.mockResolvedValue({
        ...mockTask,
        title: createDto.title,
        description: null,
      });

      const result = await service.create(1, createDto, mockMetadata);

      expect(repository.create).toHaveBeenCalledWith({
        userId: 1,
        title: 'New Task',
        description: null,
        status: 'pending',
      });
      expect(result.data.description).toBeNull();
    });
  });

  describe('update', () => {
    it('should update a task', async () => {
      const updateDto: UpdateTaskDto = {
        title: 'Updated Task',
        status: 'completed',
      };
      repository.findById.mockResolvedValue({ ...mockTask });
      repository.update.mockResolvedValue({
        ...mockTask,
        title: 'Updated Task',
        status: TaskStatus.COMPLETED,
      });

      const result = await service.update(1, 1, updateDto, mockMetadata);

      expect(repository.findById).toHaveBeenCalledWith(1, 1);
      expect(repository.update).toHaveBeenCalled();
      expect(result.data.title).toBe('Updated Task');
      expect(result.data.status).toBe('completed');
    });

    it('should throw NotFoundException when task not found', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(
        service.update(999, 1, { title: 'Test' }, mockMetadata),
      ).rejects.toThrow(NotFoundException);
    });

    it('should update only provided fields', async () => {
      const updateDto: UpdateTaskDto = {
        title: 'Only Title Updated',
      };
      const taskCopy = { ...mockTask };
      repository.findById.mockResolvedValue(taskCopy);
      repository.update.mockImplementation((task: Task) =>
        Promise.resolve(task),
      );

      await service.update(1, 1, updateDto, mockMetadata);

      expect(repository.update).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Only Title Updated',
          description: mockTask.description,
          status: mockTask.status,
        }),
      );
    });
  });

  describe('delete', () => {
    it('should soft delete a task', async () => {
      repository.findById.mockResolvedValue(mockTask);
      repository.softDelete.mockResolvedValue({
        ...mockTask,
        deletedAt: new Date(),
      });

      const result = await service.delete(1, 1, mockMetadata);

      expect(repository.findById).toHaveBeenCalledWith(1, 1);
      expect(repository.softDelete).toHaveBeenCalledWith(mockTask);
      expect(result.message).toBe('Task deleted successfully.');
    });

    it('should throw NotFoundException when task not found', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.delete(999, 1, mockMetadata)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('toResponseDto', () => {
    it('should format dates correctly', () => {
      const result = service.toResponseDto(mockTask);

      // Format: 2026-02-25T10:00:00.000000Z (6 decimal places)
      expect(result.created_at).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3,6}Z$/,
      );
      expect(result.updated_at).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3,6}Z$/,
      );
      expect(result.deleted_at).toBeNull();
      // Verify the date ends with 6 digits before Z
      expect(result.created_at.slice(-8, -1)).toMatch(/\d{6}/);
    });

    it('should use snake_case for fields', () => {
      const result = service.toResponseDto(mockTask);

      expect(result).toHaveProperty('user_id');
      expect(result).toHaveProperty('created_at');
      expect(result).toHaveProperty('updated_at');
      expect(result).toHaveProperty('deleted_at');
    });
  });
});

