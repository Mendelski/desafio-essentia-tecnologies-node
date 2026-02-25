import { UserResponseDto } from '../../users/dto/user-response.dto';

export class AuthResponseDto {
  message: string;
  user: UserResponseDto;
  token: string;
  token_type: string;
}

