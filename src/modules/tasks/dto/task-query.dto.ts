import { IsOptional, IsIn, IsNumberString } from 'class-validator';

export class TaskQueryDto {
  @IsOptional()
  @IsIn(['pending', 'completed'])
  status?: 'pending' | 'completed';

  @IsOptional()
  @IsNumberString()
  page?: string;
}

