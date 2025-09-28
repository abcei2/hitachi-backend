export interface EnvironmentVariables {
  NODE_ENV?: string;
  PORT?: number | string;
  JWT_SECRET?: string;
  JWT_EXPIRES_IN?: string;
  AUTH_PUBLIC_ROUTES?: string;
  ADMIN_EMAIL?: string;
  ADMIN_PASSWORD?: string;
  ADMIN_FIRST_NAME?: string;
  ADMIN_LAST_NAME?: string;
}
