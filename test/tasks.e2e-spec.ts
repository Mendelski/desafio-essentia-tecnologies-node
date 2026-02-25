/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Test, TestingModule } from '@nestjs/testing';
import {
  INestApplication,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { DataSource } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { User } from '../src/modules/users/entities/user.entity';
import { Task, TaskStatus } from '../src/modules/tasks/entities/task.entity';
import * as bcrypt from 'bcrypt';

describe('Tasks (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let jwtService: JwtService;
  let authToken: string;
  let testUser: User;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();

    dataSource = moduleFixture.get(DataSource);
    jwtService = moduleFixture.get(JwtService);
  });

  beforeEach(async () => {
    // Clean database using raw SQL queries
    await dataSource.query('SET FOREIGN_KEY_CHECKS = 0');
    await dataSource.query('TRUNCATE TABLE tasks');
    await dataSource.query('TRUNCATE TABLE users');
    await dataSource.query('SET FOREIGN_KEY_CHECKS = 1');

    // Create test user
    const hashedPassword = await bcrypt.hash('password123', 10);
    testUser = await dataSource.getRepository(User).save({
      name: 'Test User',
      email: 'test@example.com',
      password: hashedPassword,
    });

    // Generate auth token
    authToken = jwtService.sign({ sub: testUser.id, email: testUser.email });
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/v1/tasks', () => {
    it('should create a task', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/tasks')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'New Task',
          description: 'Task description',
          status: 'pending',
        })
        .expect(201);

      expect(response.body.data).toBeDefined();
      expect(response.body.data.title).toBe('New Task');
      expect(response.body.data.description).toBe('Task description');
      expect(response.body.data.status).toBe('pending');
      expect(response.body.data.user_id).toBe(testUser.id);
      expect(response.body.data.deleted_at).toBeNull();
    });

    it('should create a task without description', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/tasks')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Task without description',
          status: 'completed',
        })
        .expect(201);

      expect(response.body.data.title).toBe('Task without description');
      expect(response.body.data.description).toBeNull();
      expect(response.body.data.status).toBe('completed');
    });

    it('should return 422 when title is missing', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/tasks')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          status: 'pending',
        })
        .expect(422);

      expect(response.body.message).toBe('Validation failed.');
      expect(response.body.errors.title).toBeDefined();
    });

    it('should return 422 when status is invalid', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/tasks')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Task',
          status: 'invalid',
        })
        .expect(422);

      expect(response.body.message).toBe('Validation failed.');
      expect(response.body.errors.status).toBeDefined();
    });

    it('should return 401 without auth token', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/tasks')
        .send({
          title: 'Task',
          status: 'pending',
        })
        .expect(401);
    });
  });

  describe('GET /api/v1/tasks', () => {
    beforeEach(async () => {
      // Create test tasks
      await dataSource.getRepository(Task).save([
        {
          userId: testUser.id,
          title: 'Task 1',
          description: 'Description 1',
          status: TaskStatus.PENDING,
        },
        {
          userId: testUser.id,
          title: 'Task 2',
          description: 'Description 2',
          status: TaskStatus.COMPLETED,
        },
        {
          userId: testUser.id,
          title: 'Task 3',
          description: null,
          status: TaskStatus.PENDING,
        },
      ]);
    });

    it('should return paginated tasks', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/tasks')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.data).toHaveLength(3);
      expect(response.body.meta.total).toBe(3);
      expect(response.body.meta.current_page).toBe(1);
      expect(response.body.meta.per_page).toBe(15);
      expect(response.body.links.first).toBeDefined();
      expect(response.body.links.last).toBeDefined();
    });

    it('should filter by status=pending', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/tasks?status=pending')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.data).toHaveLength(2);
      const allPending = response.body.data.every(
        (t: { status: string }) => t.status === 'pending',
      );
      expect(allPending).toBe(true);
    });

    it('should filter by status=completed', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/tasks?status=completed')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].status).toBe('completed');
    });

    it('should paginate results', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/tasks?page=1')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.meta.current_page).toBe(1);
    });

    it('should return 401 without auth token', async () => {
      await request(app.getHttpServer()).get('/api/v1/tasks').expect(401);
    });
  });

  describe('GET /api/v1/tasks/:id', () => {
    let createdTask: Task;

    beforeEach(async () => {
      createdTask = await dataSource.getRepository(Task).save({
        userId: testUser.id,
        title: 'Single Task',
        description: 'Single Description',
        status: TaskStatus.PENDING,
      });
    });

    it('should return a single task', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/tasks/${createdTask.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.data.id).toBe(createdTask.id);
      expect(response.body.data.title).toBe('Single Task');
      expect(response.body.data.user_id).toBe(testUser.id);
    });

    it('should return 404 for non-existent task', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/tasks/99999')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.message).toBe('Resource not found.');
    });

    it('should not return another user task', async () => {
      // Create another user and task
      const otherUser = await dataSource.getRepository(User).save({
        name: 'Other User',
        email: 'other@example.com',
        password: 'hashedpassword',
      });
      const otherTask = await dataSource.getRepository(Task).save({
        userId: otherUser.id,
        title: 'Other Task',
        status: TaskStatus.PENDING,
      });

      await request(app.getHttpServer())
        .get(`/api/v1/tasks/${otherTask.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });
  });

  describe('PUT /api/v1/tasks/:id', () => {
    let createdTask: Task;

    beforeEach(async () => {
      createdTask = await dataSource.getRepository(Task).save({
        userId: testUser.id,
        title: 'Original Title',
        description: 'Original Description',
        status: TaskStatus.PENDING,
      });
    });

    it('should update a task', async () => {
      const response = await request(app.getHttpServer())
        .put(`/api/v1/tasks/${createdTask.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Updated Title',
          status: 'completed',
        })
        .expect(200);

      expect(response.body.data.title).toBe('Updated Title');
      expect(response.body.data.status).toBe('completed');
      expect(response.body.data.description).toBe('Original Description');
    });

    it('should update only provided fields', async () => {
      const response = await request(app.getHttpServer())
        .put(`/api/v1/tasks/${createdTask.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          description: 'New Description',
        })
        .expect(200);

      expect(response.body.data.title).toBe('Original Title');
      expect(response.body.data.description).toBe('New Description');
      expect(response.body.data.status).toBe('pending');
    });

    it('should return 404 for non-existent task', async () => {
      await request(app.getHttpServer())
        .put('/api/v1/tasks/99999')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ title: 'Test' })
        .expect(404);
    });

    it('should return 422 for invalid status', async () => {
      const response = await request(app.getHttpServer())
        .put(`/api/v1/tasks/${createdTask.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ status: 'invalid' })
        .expect(422);

      expect(response.body.errors.status).toBeDefined();
    });
  });

  describe('DELETE /api/v1/tasks/:id', () => {
    let createdTask: Task;

    beforeEach(async () => {
      createdTask = await dataSource.getRepository(Task).save({
        userId: testUser.id,
        title: 'Task to delete',
        status: TaskStatus.PENDING,
      });
    });

    it('should soft delete a task', async () => {
      const response = await request(app.getHttpServer())
        .delete(`/api/v1/tasks/${createdTask.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.message).toBe('Task deleted successfully.');

      // Verify soft delete
      const deletedTask = await dataSource.getRepository(Task).findOne({
        where: { id: createdTask.id },
        withDeleted: true,
      });
      expect(deletedTask).toBeDefined();
      expect(deletedTask?.deletedAt).not.toBeNull();
    });

    it('should return 404 for non-existent task', async () => {
      await request(app.getHttpServer())
        .delete('/api/v1/tasks/99999')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });

    it('should not allow deleting already deleted task', async () => {
      // First delete
      await request(app.getHttpServer())
        .delete(`/api/v1/tasks/${createdTask.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Second delete should return 404
      await request(app.getHttpServer())
        .delete(`/api/v1/tasks/${createdTask.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });
  });
});

