import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

/** Allows admins and super admins. */
@Injectable()
export class StaffGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const role = context.switchToHttp().getRequest().user?.systemRole;
    if (role !== 'admin' && role !== 'superadmin') {
      throw new ForbiddenException('Admin access required');
    }
    return true;
  }
}
