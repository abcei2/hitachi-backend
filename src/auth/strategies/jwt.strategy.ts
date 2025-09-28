import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-jwt';
import type { JwtFromRequestFunction, StrategyOptions } from 'passport-jwt';
import type { Request } from 'express';
import type { EnvironmentVariables } from '../../config/environment.types';

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService<EnvironmentVariables>) {
    const jwtFromRequest: JwtFromRequestFunction = (request: Request) => {
      const authorization = request.get('authorization');
      if (!authorization) {
        return null;
      }

      const [type, token] = authorization.split(' ');
      if (type?.toLowerCase() !== 'bearer' || !token) {
        return null;
      }

      return token;
    };

    const secret = configService.get<string>('JWT_SECRET') ?? 'change-me';
    /* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call */
    const strategyOptions = {
      jwtFromRequest,
      ignoreExpiration: false,
      secretOrKey: secret,
    } satisfies StrategyOptions;

    super(strategyOptions);
    /* eslint-enable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call */
  }

  validate(payload: JwtPayload) {
    return payload;
  }
}
