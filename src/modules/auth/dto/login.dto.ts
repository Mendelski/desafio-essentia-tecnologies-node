import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'The email field must be a valid email address.' })
  @IsString({ message: 'The email field must be a string.' })
  @IsNotEmpty({ message: 'The email field is required.' })
  email: string;

  @IsString({ message: 'The password field must be a string.' })
  @IsNotEmpty({ message: 'The password field is required.' })
  password: string;
}

