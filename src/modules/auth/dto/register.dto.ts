import { IsEmail, IsNotEmpty, IsString, Validate, ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';

@ValidatorConstraint({ name: 'Match', async: false })
export class MatchConstraint implements ValidatorConstraintInterface {
  validate(value: string, args: ValidationArguments): boolean {
    const [relatedPropertyName] = args.constraints as string[];
    const relatedValue = (args.object as Record<string, unknown>)[relatedPropertyName];
    return value === relatedValue;
  }

  defaultMessage(args: ValidationArguments): string {
    const [relatedPropertyName] = args.constraints as string[];
    return `The ${args.property} field confirmation does not match.`;
  }
}

export class RegisterDto {
  @IsString({ message: 'The name field must be a string.' })
  @IsNotEmpty({ message: 'The name field is required.' })
  name: string;

  @IsEmail({}, { message: 'The email field must be a valid email address.' })
  @IsString({ message: 'The email field must be a string.' })
  @IsNotEmpty({ message: 'The email field is required.' })
  email: string;

  @IsString({ message: 'The password field must be a string.' })
  @IsNotEmpty({ message: 'The password field is required.' })
  password: string;

  @IsString({ message: 'The password_confirmation field must be a string.' })
  @IsNotEmpty({ message: 'The password_confirmation field is required.' })
  @Validate(MatchConstraint, ['password'])
  password_confirmation: string;
}

