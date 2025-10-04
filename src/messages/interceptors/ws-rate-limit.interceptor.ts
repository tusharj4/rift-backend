import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { WsException } from '@nestjs/websockets';

interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
}

@Injectable()
export class WsRateLimitInterceptor implements NestInterceptor {
  private readonly logger = new Logger(WsRateLimitInterceptor.name);
  private readonly requestCounts = new Map<string, { count: number; resetTime: number }>();
  private readonly config: RateLimitConfig = {
    maxRequests: 50, // Max 50 requests per window
    windowMs: 60000, // 1 minute window
    skipSuccessfulRequests: false,
    skipFailedRequests: false
  };

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const client = context.switchToWs().getClient();
    const userId = client.data?.user?.sub || client.id;
    const event = context.getHandler().name;

    // Check rate limit
    if (!this.checkRateLimit(userId, event)) {
      throw new WsException('Rate limit exceeded. Please slow down.');
    }

    return next.handle().pipe(
      tap(() => {
        // Log successful request
        this.logger.debug(`WebSocket event ${event} processed for user ${userId}`);
      }),
      catchError((error) => {
        // Log failed request
        this.logger.error(`WebSocket event ${event} failed for user ${userId}:`, error);
        throw error;
      })
    );
  }

  private checkRateLimit(userId: string, event: string): boolean {
    const now = Date.now();
    const key = `${userId}:${event}`;
    const userRequests = this.requestCounts.get(key);

    if (!userRequests || now > userRequests.resetTime) {
      // Reset or initialize counter
      this.requestCounts.set(key, {
        count: 1,
        resetTime: now + this.config.windowMs
      });
      return true;
    }

    if (userRequests.count >= this.config.maxRequests) {
      this.logger.warn(`Rate limit exceeded for user ${userId} on event ${event}`);
      return false;
    }

    userRequests.count++;
    return true;
  }

  // Clean up expired entries
  cleanup() {
    const now = Date.now();
    for (const [key, data] of this.requestCounts) {
      if (now > data.resetTime) {
        this.requestCounts.delete(key);
      }
    }
  }
}
