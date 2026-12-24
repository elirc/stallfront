import { loadEnv, type Env } from '@stallfront/config';

export const ENV = Symbol('ENV');
export type { Env };

export const envProvider = { provide: ENV, useFactory: () => loadEnv() };
