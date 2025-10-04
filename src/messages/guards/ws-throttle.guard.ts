import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { WsException } from '@nestjs/websockets';
import { Socket } from 'socket.io';

interface ThrottleConfig {
  maxRequests: number;
  windowMs: number;
  message?: string;
}

@Injectable()
export class WsThrottleGuard implements CanActivate {
  private readonly requestCounts = new Map<string, { count: number; resetTime: number }>();
  private readonly config: ThrottleConfig = {
    maxRequests: 100, // Max 100 requests per window
    windowMs: 60000, // 1 minute window
    message: 'Too many requests, please try again later'
  };

  canActivate(context: ExecutionContext): boolean {
    const client: Socket = context.switchToWs().getClient();
    const userId = client.data?.user?.sub || client.id;
    
    const now = Date.now();
    const userRequests = this.requestCounts.get(userId);

    if (!userRequests || now > userRequests.resetTime) {
      // Reset or initialize counter
      this.requestCounts.set(userId, {
        count: 1,
        resetTime: now + this.config.windowMs
      });
      return true;
    }

    if (userRequests.count >= this.config.maxRequests) {
      throw new WsException(this.config.message);
    }

    userRequests.count++;
    return true;
  }

  // Clean up expired entries periodically
  cleanup() {
    const now = Date.now();
    for (const [userId, data] of this.requestCounts) {
      if (now > data.resetTime) {
        this.requestCounts.delete(userId);
      }
    }
  }
}
