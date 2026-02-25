/* eslint-disable @typescript-eslint/unbound-method */
import { Test, TestingModule } from '@nestjs/testing';
import { TasksController } from './tasks.controller';
import { TasksService } from '../services/tasks.service';
import { User } from '../../users/entities/user.entity';
import { CreateTaskDto } from '../dto/create-task.dto';
import { UpdateTaskDto } from '../dto/update-task.dto';
import { TaskQueryDto } from '../dto/task-query.dto';
import { Request } from 'express';

describe('TasksController', () => {
  let controller: TasksController;
  let service: jest.Mocked<TasksService>;

  const mockUser: User = {
    id: 1,
    name: 'Test User',
    email: 'test@example.com',
    password: 'hashed',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockTaskResponse = {
    data: {
      id: 1,
      user_id: 1,
      title: 'Test Task',
      description: 'Test Description',
      status: 'pending' as const,
      created_at: '2026-02-25T10:00:00.000000Z',
      updated_at: '2026-02-25T10:00:00.000000Z',
      deleted_at: null,
    },
  };

  const mockPaginatedResponse = {
    data: [mockTaskResponse.data],
    links: {
      first: '/api/v1/tasks?page=1',
      last: '/api/v1/tasks?page=1',
      prev: null,
      next: null,
    },
    meta: {
      current_page: 1,
      from: 1,
      last_page: 1,
      links: [],
      path: '/api/v1/tasks',
      per_page: 15,
      to: 1,
      total: 1,
    },
  };

  const mockRequest = {
    protocol: 'http',
    ip: '127.0.0.1',
    socket: { remoteAddress: '127.0.0.1' },
    get: jest.fn().mockImplementation((header: string) => {
      if (header === 'host') return 'localhost:3000';
      if (header === 'user-agent') return 'Jest Test Agent';
      return undefined;
    }),
  } as unknown as Request;

  const mockService = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TasksController],
      providers: [
        {
          provide: TasksService,
          useValue: mockService,
        },
      ],
    }).compile();

    controller = module.get<TasksController>(TasksController);
    service = module.get(TasksService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should return paginated tasks', async () => {
      service.findAll.mockResolvedValue(mockPaginatedResponse);
      const query: TaskQueryDto = {};

      const result = await controller.findAll(mockUser, query, mockRequest);

      expect(service.findAll).toHaveBeenCalledWith(
        1,
        undefined,
        1,
        'http://localhost:3000/api/v1/tasks',
      );
      expect(result).toEqual(mockPaginatedResponse);
    });

    it('should pass status filter to service', async () => {
      service.findAll.mockResolvedValue(mockPaginatedResponse);
      const query: TaskQueryDto = { status: 'pending' };

      await controller.findAll(mockUser, query, mockRequest);

      expect(service.findAll).toHaveBeenCalledWith(
        1,
        'pending',
        1,
        'http://localhost:3000/api/v1/tasks',
      );
    });

    it('should pass page parameter to service', async () => {
      service.findAll.mockResolvedValue(mockPaginatedResponse);
      const query: TaskQueryDto = { page: '2' };

      await controller.findAll(mockUser, query, mockRequest);

      expect(service.findAll).toHaveBeenCalledWith(
        1,
        undefined,
        2,
        'http://localhost:3000/api/v1/tasks',
      );
    });
  });

  describe('create', () => {
    it('should create a task', async () => {
      service.create.mockResolvedValue(mockTaskResponse);
      const createDto: CreateTaskDto = {
        title: 'Test Task',
        description: 'Test Description',
        status: 'pending',
      };

      const result = await controller.create(mockUser, createDto, mockRequest);

      expect(service.create).toHaveBeenCalledWith(1, createDto, {
        ip: '127.0.0.1',
        user_agent: 'Jest Test Agent',
      });
      expect(result).toEqual(mockTaskResponse);
    });
  });

  describe('findOne', () => {
    it('should return a task', async () => {
      service.findOne.mockResolvedValue(mockTaskResponse);

      const result = await controller.findOne(mockUser, 1);

      expect(service.findOne).toHaveBeenCalledWith(1, 1);
      expect(result).toEqual(mockTaskResponse);
    });
  });

  describe('update', () => {
    it('should update a task', async () => {
      const updatedResponse = {
        data: { ...mockTaskResponse.data, title: 'Updated Task' },
      };
      service.update.mockResolvedValue(updatedResponse);
      const updateDto: UpdateTaskDto = { title: 'Updated Task' };

      const result = await controller.update(
        mockUser,
        1,
        updateDto,
        mockRequest,
      );

      expect(service.update).toHaveBeenCalledWith(1, 1, updateDto, {
        ip: '127.0.0.1',
        user_agent: 'Jest Test Agent',
      });
      expect(result.data.title).toBe('Updated Task');
    });
  });

  describe('delete', () => {
    it('should delete a task', async () => {
      service.delete.mockResolvedValue({
        message: 'Task deleted successfully.',
      });

      const result = await controller.delete(mockUser, 1, mockRequest);

      expect(service.delete).toHaveBeenCalledWith(1, 1, {
        ip: '127.0.0.1',
        user_agent: 'Jest Test Agent',
      });
      expect(result.message).toBe('Task deleted successfully.');
    });
  });
});
