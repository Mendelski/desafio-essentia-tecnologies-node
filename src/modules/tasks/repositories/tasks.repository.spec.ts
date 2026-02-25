/* eslint-disable @typescript-eslint/unbound-method */
import { Test, TestingModule } from '@nestjs/testing';
import { TasksRepository } from './tasks.repository';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Task, TaskStatus } from '../entities/task.entity';
import { Repository } from 'typeorm';
import { User } from '../../users/entities/user.entity';

describe('TasksRepository', () => {
  let repository: TasksRepository;
  let typeOrmRepository: jest.Mocked<Repository<Task>>;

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
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    user: mockUser,
  };

  const mockTypeOrmRepository = {
    findOne: jest.fn(),
    findAndCount: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    softRemove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksRepository,
        {
          provide: getRepositoryToken(Task),
          useValue: mockTypeOrmRepository,
        },
      ],
    }).compile();

    repository = module.get<TasksRepository>(TasksRepository);
    typeOrmRepository = module.get(getRepositoryToken(Task));

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });

  describe('findById', () => {
    it('should find a task by id and userId', async () => {
      typeOrmRepository.findOne.mockResolvedValue(mockTask);

      const result = await repository.findById(1, 1);

      expect(typeOrmRepository.findOne).toHaveBeenCalledWith({
        where: { id: 1, userId: 1 },
      });
      expect(result).toEqual(mockTask);
    });

    it('should return null when task not found', async () => {
      typeOrmRepository.findOne.mockResolvedValue(null);

      const result = await repository.findById(999, 1);

      expect(result).toBeNull();
    });
  });

  describe('findPaginated', () => {
    it('should return paginated results', async () => {
      typeOrmRepository.findAndCount.mockResolvedValue([[mockTask], 1]);

      const result = await repository.findPaginated({
        userId: 1,
        page: 1,
        perPage: 15,
      });

      expect(typeOrmRepository.findAndCount).toHaveBeenCalledWith({
        where: { userId: 1 },
        order: { createdAt: 'DESC' },
        skip: 0,
        take: 15,
      });
      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
    });

    it('should filter by status', async () => {
      typeOrmRepository.findAndCount.mockResolvedValue([[mockTask], 1]);

      await repository.findPaginated({
        userId: 1,
        status: TaskStatus.PENDING,
        page: 1,
        perPage: 15,
      });

      expect(typeOrmRepository.findAndCount).toHaveBeenCalledWith({
        where: { userId: 1, status: TaskStatus.PENDING },
        order: { createdAt: 'DESC' },
        skip: 0,
        take: 15,
      });
    });

    it('should calculate correct offset for page 2', async () => {
      typeOrmRepository.findAndCount.mockResolvedValue([[], 0]);

      await repository.findPaginated({
        userId: 1,
        page: 2,
        perPage: 15,
      });

      expect(typeOrmRepository.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 15,
          take: 15,
        }),
      );
    });
  });

  describe('create', () => {
    it('should create and save a task', async () => {
      typeOrmRepository.create.mockReturnValue(mockTask);
      typeOrmRepository.save.mockResolvedValue(mockTask);

      const result = await repository.create({
        userId: 1,
        title: 'Test Task',
        description: 'Test Description',
        status: TaskStatus.PENDING,
      });

      expect(typeOrmRepository.create).toHaveBeenCalled();
      expect(typeOrmRepository.save).toHaveBeenCalled();
      expect(result).toEqual(mockTask);
    });
  });

  describe('update', () => {
    it('should save the updated task', async () => {
      typeOrmRepository.save.mockResolvedValue(mockTask);

      const result = await repository.update(mockTask);

      expect(typeOrmRepository.save).toHaveBeenCalledWith(mockTask);
      expect(result).toEqual(mockTask);
    });
  });

  describe('softDelete', () => {
    it('should soft remove the task', async () => {
      const deletedTask = { ...mockTask, deletedAt: new Date() };
      typeOrmRepository.softRemove.mockResolvedValue(deletedTask);

      const result = await repository.softDelete(mockTask);

      expect(typeOrmRepository.softRemove).toHaveBeenCalledWith(mockTask);
      expect(result.deletedAt).toBeDefined();
    });
  });
});
