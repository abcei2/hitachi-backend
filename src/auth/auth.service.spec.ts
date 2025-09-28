import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@prisma/client';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import type { EnvironmentVariables } from '../config/environment.types';

const mockDate = new Date('2025-09-28T00:00:00.000Z');

const userFixture = {
  id: 'user-1',
  email: 'admin@example.com',
  password: 'hashed',
  role: UserRole.ADMIN,
  isActive: true,
  firstName: 'Admin',
  lastName: 'User',
  createdAt: mockDate,
  updatedAt: mockDate,
};

const sanitizedFixture = {
  id: userFixture.id,
  email: userFixture.email,
  role: userFixture.role,
  isActive: userFixture.isActive,
  firstName: userFixture.firstName,
  lastName: userFixture.lastName,
  createdAt: userFixture.createdAt,
  updatedAt: userFixture.updatedAt,
};

describe('AuthService', () => {
  let authService: AuthService;
  let usersService: jest.Mocked<Partial<UsersService>>;
  let jwtService: jest.Mocked<Partial<JwtService>>;
  let configService: jest.Mocked<Partial<ConfigService<EnvironmentVariables>>>;

  beforeEach(async () => {
    usersService = {
      findByEmail: jest.fn().mockResolvedValue(userFixture),
      validatePassword: jest.fn().mockResolvedValue(true),
      sanitize: jest.fn().mockReturnValue(sanitizedFixture),
    };

    jwtService = {
      signAsync: jest.fn().mockResolvedValue('signed-token'),
    };

    configService = {
      get: jest
        .fn()
        .mockImplementation((key: string, defaultValue?: string) => {
          if (key === 'JWT_EXPIRES_IN') {
            return '2h';
          }
          return defaultValue;
        }),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    authService = moduleRef.get(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('returns a sanitized user when credentials are valid', async () => {
    const result = await authService.validateUser(
      'admin@example.com',
      'secret',
    );

    expect(usersService.findByEmail).toHaveBeenCalledWith('admin@example.com');
    expect(usersService.validatePassword).toHaveBeenCalledWith(
      userFixture,
      'secret',
    );
    expect(usersService.sanitize).toHaveBeenCalledWith(userFixture);
    expect(result).toEqual(sanitizedFixture);
  });

  it('throws if the user cannot be found', async () => {
    usersService.findByEmail = jest.fn().mockResolvedValue(null);

    await expect(
      authService.validateUser('missing@example.com', 'secret'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('throws if the account is disabled', async () => {
    usersService.findByEmail = jest
      .fn()
      .mockResolvedValue({ ...userFixture, isActive: false });

    await expect(
      authService.validateUser('admin@example.com', 'secret'),
    ).rejects.toThrow('Account is disabled');
  });

  it('throws if the password is invalid', async () => {
    usersService.validatePassword = jest.fn().mockResolvedValue(false);

    await expect(
      authService.login('admin@example.com', 'bad-password'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('returns a JWT payload on successful login', async () => {
    const result = await authService.login('admin@example.com', 'secret');

    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: sanitizedFixture.id,
      email: sanitizedFixture.email,
      role: sanitizedFixture.role,
    });
    expect(result).toEqual({
      accessToken: 'signed-token',
      expiresIn: '2h',
      tokenType: 'Bearer',
      user: sanitizedFixture,
    });
  });
});
