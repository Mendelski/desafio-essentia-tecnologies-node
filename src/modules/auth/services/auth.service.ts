import { Injectable, UnauthorizedException, UnprocessableEntityException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../../users/services/users.service';
import { RegisterDto } from '../dto/register.dto';
import { LoginDto } from '../dto/login.dto';
import { AuthResponseDto } from '../dto/auth-response.dto';
import { TokenResponseDto } from '../dto/token-response.dto';
import { User } from '../../users/entities/user.entity';
import { JwtPayload } from '../strategies/jwt.strategy';

@Injectable()
export class AuthService {
  private readonly blacklistedTokens: Set<string> = new Set();

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(registerDto: RegisterDto): Promise<AuthResponseDto> {
    const emailExists = await this.usersService.existsByEmail(registerDto.email);

    if (emailExists) {
      throw new UnprocessableEntityException({
        message: 'Validation failed.',
        errors: {
          email: ['The email has already been taken.'],
        },
      });
    }

    const hashedPassword = await bcrypt.hash(registerDto.password, 10);

    const user = await this.usersService.create({
      name: registerDto.name,
      email: registerDto.email,
      password: hashedPassword,
    });

    const token = this.generateToken(user);

    return {
      message: 'User registered successfully.',
      user: this.usersService.toResponseDto(user),
      token,
      token_type: 'bearer',
    };
  }

  async login(loginDto: LoginDto): Promise<TokenResponseDto> {
    const user = await this.usersService.findByEmail(loginDto.email);

    if (!user) {
      throw new UnauthorizedException('Unauthenticated.');
    }

    const isPasswordValid = await bcrypt.compare(loginDto.password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Unauthenticated.');
    }

    const token = this.generateToken(user);

    return {
      token,
      token_type: 'bearer',
      expires_in: this.configService.get<number>('jwt.expiresIn') || 3600,
    };
  }

  async refresh(user: User): Promise<TokenResponseDto> {
    const token = this.generateToken(user);

    return {
      token,
      token_type: 'bearer',
      expires_in: this.configService.get<number>('jwt.expiresIn') || 3600,
    };
  }

  async logout(token: string): Promise<{ message: string }> {
    this.blacklistedTokens.add(token);

    return {
      message: 'Successfully logged out.',
    };
  }

  isTokenBlacklisted(token: string): boolean {
    return this.blacklistedTokens.has(token);
  }

  private generateToken(user: User): string {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
    };

    return this.jwtService.sign(payload);
  }
}

