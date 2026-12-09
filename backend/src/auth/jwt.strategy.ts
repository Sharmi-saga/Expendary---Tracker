import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET', 'supersecretfinancetrackerjwtkey2026!@#$%^'),
    });
  }

  async validate(payload: { sub: string; email: string; iat?: number }) {
    const user = await this.usersService.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('User not found or token expired');
    }
    if (user.isActive === false) {
      throw new UnauthorizedException('This account has been disabled');
    }
    if (user.passwordChangedAt && payload.iat && payload.iat * 1000 < user.passwordChangedAt.getTime() - 1000) {
      throw new UnauthorizedException('Password was changed. Please log in again.');
    }
    return {
      userId: payload.sub,
      email: payload.email,
      name: user.name,
      role: user.role,
      systemRole: user.systemRole,
      defaultCurrency: user.defaultCurrency,
    };
  }
}
