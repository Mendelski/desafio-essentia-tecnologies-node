import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { TasksService } from '../services/tasks.service';
import { CreateTaskDto } from '../dto/create-task.dto';
import { UpdateTaskDto } from '../dto/update-task.dto';
import { TaskQueryDto } from '../dto/task-query.dto';
import {
  TaskDataResponseDto,
  PaginatedTasksResponseDto,
} from '../dto/task-response.dto';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { User } from '../../users/entities/user.entity';
import { RequestMetadata } from '../../../common/interfaces/request-metadata.interface';

@Controller({
  path: 'tasks',
  version: '1',
})
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  private extractMetadata(request: Request): RequestMetadata {
    return {
      ip: request.ip || request.socket?.remoteAddress || 'unknown',
      user_agent: request.get('user-agent') || 'unknown',
    };
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  async findAll(
    @CurrentUser() user: User,
    @Query() query: TaskQueryDto,
    @Req() request: Request,
  ): Promise<PaginatedTasksResponseDto> {
    const page = query.page ? parseInt(query.page, 10) : 1;
    const basePath = `${request.protocol}://${request.get('host')}/api/v1/tasks`;
    return this.tasksService.findAll(user.id, query.status, page, basePath);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @CurrentUser() user: User,
    @Body() createTaskDto: CreateTaskDto,
    @Req() request: Request,
  ): Promise<TaskDataResponseDto> {
    const metadata = this.extractMetadata(request);
    return this.tasksService.create(user.id, createTaskDto, metadata);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async findOne(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<TaskDataResponseDto> {
    return this.tasksService.findOne(id, user.id);
  }

  @Put(':id')
  @HttpCode(HttpStatus.OK)
  async update(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() updateTaskDto: UpdateTaskDto,
    @Req() request: Request,
  ): Promise<TaskDataResponseDto> {
    const metadata = this.extractMetadata(request);
    return this.tasksService.update(id, user.id, updateTaskDto, metadata);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async delete(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request,
  ): Promise<{ message: string }> {
    const metadata = this.extractMetadata(request);
    return this.tasksService.delete(id, user.id, metadata);
  }
}

