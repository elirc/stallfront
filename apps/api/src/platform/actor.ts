import {
  createParamDecorator,
  Injectable,
  SetMetadata,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { SellerRole, StaffRole } from '@stallfront/db';
import type { Request } from 'express';
import { AppError } from './problem';

export interface UserActor {
  type: 'user';
  userId: string;
  sessionId: string;
  staffRole?: StaffRole;
  seller?: { sellerId: string; role: SellerRole };
}
export interface ApiKeyActor {
  type: 'apiKey';
  keyId: string;
  sellerId: string;
  scopes: string[];
}
export type Actor = { type: 'guest' } | UserActor | ApiKeyActor;

export type RequestWithActor = Request & { id: string; actor?: Actor };

type Audience = 'public' | 'user' | 'seller' | 'staff' | 'apiKey';
const ALLOW = 'stallfront:allow';

/**
 * Who may call a route. Every route needs one, and a route without it is refused.
 * This checks the kind of caller only. The service still has to check that the
 * caller may touch this particular record (ADR 7).
 */
export const Allow = (...audiences: Audience[]) => SetMetadata(ALLOW, audiences);

export const CurrentActor = createParamDecorator(
  (_: unknown, context: ExecutionContext): Actor =>
    context.switchToHttp().getRequest<RequestWithActor>().actor ?? { type: 'guest' },
);

const matches: Record<Audience, (actor: Actor) => boolean> = {
  public: () => true,
  user: (a) => a.type === 'user',
  seller: (a) => a.type === 'user' && a.seller !== undefined,
  staff: (a) => a.type === 'user' && a.staffRole !== undefined,
  apiKey: (a) => a.type === 'apiKey',
};

@Injectable()
export class ActorGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const audiences = this.reflector.getAllAndOverride<Audience[] | undefined>(ALLOW, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!audiences) {
      throw new Error(`${context.getClass().name} has a route without @Allow()`);
    }
    const actor = context.switchToHttp().getRequest<RequestWithActor>().actor ?? { type: 'guest' };
    if (audiences.some((audience) => matches[audience](actor))) return true;
    throw actor.type === 'guest' ? AppError.unauthenticated() : AppError.forbidden();
  }
}

export function requireUser(actor: Actor): UserActor {
  if (actor.type !== 'user') throw AppError.unauthenticated();
  return actor;
}

export function requireSeller(actor: Actor): { sellerId: string; role: SellerRole } {
  const { seller } = requireUser(actor);
  if (!seller) throw AppError.forbidden();
  return seller;
}
