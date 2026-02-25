import { IsOptional, IsString, Matches, Validate, ValidatorConstraint, ValidatorConstraintInterface, ValidationArguments } from 'class-validator';

@ValidatorConstraint({ name: 'isEndDateGreaterOrEqual', async: false })
class IsEndDateGreaterOrEqual implements ValidatorConstraintInterface {
  validate(endDate: string, args: ValidationArguments): boolean {
    const object = args.object as ActivityLogQueryDto;
    if (!endDate || !object.start_date) {
      return true;
    }
    return new Date(endDate) >= new Date(object.start_date);
  }

  defaultMessage(): string {
    return 'end_date must be greater than or equal to start_date';
  }
}

export class ActivityLogQueryDto {
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'start_date must be in Y-m-d format',
  })
  start_date?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'end_date must be in Y-m-d format',
  })
  @Validate(IsEndDateGreaterOrEqual)
  end_date?: string;

  @IsOptional()
  @IsString()
  cursor?: string;
}

