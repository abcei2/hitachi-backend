import { Injectable } from '@nestjs/common';
import { User } from '@prisma/client';
import { compare } from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  async validatePassword(
    user: Pick<User, 'password'>,
    plainPassword: string,
  ): Promise<boolean> {
    return compare(plainPassword, user.password);
  }

  sanitize(user: User): Omit<User, 'password'> {
    const { password, ...safeUser } = user;
    void password;
    return safeUser;
  }
}
