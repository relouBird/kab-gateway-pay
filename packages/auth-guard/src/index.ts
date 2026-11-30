import {
  applyDecorators,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import jwt, { type JwtPayload } from "jsonwebtoken";
import {
  PERMISSION_CATALOG,
  PERMISSION_CATALOG_VERSION,
  type Permission,
  type SubjectType,
} from "@kgpay/contracts";
import type { Request } from "express";

export const AUTH_TOKEN_OPTIONS = Symbol("AUTH_TOKEN_OPTIONS");
export const REQUIRED_PERMISSIONS = "requiredPermissions";

export interface AuthTokenOptions {
  issuer: string;
  audience: string;
  verificationSecrets: readonly string[];
}

export interface AuthContext {
  identityId: string;
  sessionId: string;
  subjectType: SubjectType;
  roles: string[];
  permissions: Permission[];
}

export interface AuthenticatedRequest extends Request {
  auth: AuthContext;
}

export const RequirePermission = (...permissions: Permission[]) =>
  applyDecorators(SetMetadata(REQUIRED_PERMISSIONS, permissions));

export function verifySignedToken(
  token: string,
  options: AuthTokenOptions,
): JwtPayload {
  const decoded = jwt.decode(token, { complete: true });
  if (
    !decoded ||
    typeof decoded === "string" ||
    decoded.header.alg !== "HS256"
  ) {
    throw new UnauthorizedException("Invalid token.");
  }

  for (const secret of options.verificationSecrets) {
    try {
      const claims = jwt.verify(token, secret, {
        algorithms: ["HS256"],
        issuer: options.issuer,
        audience: options.audience,
      });
      if (typeof claims !== "string") {
        return claims;
      }
    } catch {
      continue;
    }
  }
  throw new UnauthorizedException("Invalid token.");
}

@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(
    @Inject(AUTH_TOKEN_OPTIONS) private readonly options: AuthTokenOptions,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const match = request.header("authorization")?.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      throw new UnauthorizedException("Authentication is required.");
    }

    const claims = verifySignedToken(match[1], this.options);
    if (
      typeof claims.sub !== "string" ||
      typeof claims.sid !== "string" ||
      (claims.typ !== "CUSTOMER" && claims.typ !== "STAFF") ||
      claims.pv !== PERMISSION_CATALOG_VERSION ||
      !Array.isArray(claims.roles) ||
      !claims.roles.every(
        (role): role is string => typeof role === "string" && role.length > 0,
      ) ||
      !Array.isArray(claims.permissions) ||
      !claims.permissions.every(
        (permission): permission is Permission =>
          typeof permission === "string" &&
          (PERMISSION_CATALOG as readonly string[]).includes(permission),
      ) ||
      !Array.isArray(claims.amr) ||
      !claims.amr.includes("pwd") ||
      !claims.amr.includes("otp")
    ) {
      throw new UnauthorizedException("Invalid access token.");
    }

    request.auth = {
      identityId: claims.sub,
      sessionId: claims.sid,
      subjectType: claims.typ,
      roles: claims.roles,
      permissions: claims.permissions,
    };
    return true;
  }
}

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required =
      this.reflector.getAllAndOverride<Permission[]>(REQUIRED_PERMISSIONS, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];
    if (!required.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (
      !request.auth ||
      !required.every((permission) =>
        request.auth.permissions.includes(permission),
      )
    ) {
      throw new ForbiddenException(
        "You do not have permission to perform this action.",
      );
    }
    return true;
  }
}
