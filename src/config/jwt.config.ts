import { JwtModuleOptions } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

export const getJwtConfig = (configService: ConfigService): JwtModuleOptions => ({
  secret: configService.get('JWT_SECRET', 'your-super-secret-jwt-key-change-in-production'),
  signOptions: {
    expiresIn: configService.get('JWT_EXPIRES_IN', '7d'), // 7 days
    issuer: 'rift-marketplace',
    audience: 'rift-users',
  },
  verifyOptions: {
    issuer: 'rift-marketplace',
    audience: 'rift-users',
  },
});
