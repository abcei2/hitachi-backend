import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { User } from '@prisma/client';
import { UsersService } from '../users/users.service';
import type { EnvironmentVariables } from '../config/environment.types';

interface JwtPayload {
  sub: string;
  email: string;
  role: string;
}

type SanitizedUser = Omit<User, 'password'>;

export interface AuthResponse {
  accessToken: string;
  expiresIn: string | number;
  tokenType: 'Bearer';
  user: SanitizedUser;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<EnvironmentVariables>,
  ) {}

  async validateUser(email: string, password: string): Promise<SanitizedUser> {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Account is disabled');
    }

    const isValidPassword = await this.usersService.validatePassword(
      user,
      password,
    );
    if (!isValidPassword) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.usersService.sanitize(user);
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    const user = await this.validateUser(email, password);
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const expiresIn = this.configService.get<string | number>(
      'JWT_EXPIRES_IN',
      '1h',
    );

    return {
      accessToken: await this.jwtService.signAsync(payload),
      expiresIn,
      tokenType: 'Bearer',
      user,
    };
  }
}
