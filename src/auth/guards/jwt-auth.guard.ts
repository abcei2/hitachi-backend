import { ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { pathToRegexp } from 'path-to-regexp';
import type { Request } from 'express';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import type { EnvironmentVariables } from '../../config/environment.types';

type PublicRouteRule = {
  regex: RegExp;
  methods?: Set<string>;
};

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  private readonly rules: PublicRouteRule[];
  private readonly defaultPatterns = ['/docs', '/docs-json'];

  constructor(
    private readonly reflector: Reflector,
    configService: ConfigService<EnvironmentVariables>,
  ) {
    super();
    const configuredRoutes = configService.get<string>('AUTH_PUBLIC_ROUTES');
    this.rules = [
      ...this.defaultPublicRoutes(),
      ...this.parsePublicRoutes(configuredRoutes),
    ];
  }

  async canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    if (request && this.isPublicRoute(request.method, request.path)) {
      return true;
    }

    return (await super.canActivate(context)) as boolean;
  }

  private isPublicRoute(method: string, path: string) {
    return this.rules.some(({ regex, methods }) => {
      if (methods && !methods.has(method.toUpperCase())) {
        return false;
      }
      return regex.test(path);
    });
  }

  private parsePublicRoutes(rawValue?: string | null): PublicRouteRule[] {
    if (!rawValue) {
      return [];
    }

    return rawValue
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean)
      .map((entry) => this.createRule(entry));
  }

  private createRule(entry: string): PublicRouteRule {
    const parts = entry.split(/\s+/).filter(Boolean);
    let method: string | undefined;
    let path = entry;

    if (parts.length > 1) {
      method = parts[0].toUpperCase();
      path = parts.slice(1).join(' ');
    } else {
      path = parts[0];
    }

    if (!path.startsWith('/')) {
      path = `/${path}`;
    }

    return {
      regex: pathToRegexp(path, [], {
        sensitive: false,
        strict: false,
        end: false,
      }),
      methods: method ? new Set([method]) : undefined,
    };
  }

  private defaultPublicRoutes(): PublicRouteRule[] {
    return this.defaultPatterns.map((pattern) => this.createRule(pattern));
  }
}
