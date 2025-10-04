import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { User } from '../database/entities/user.entity';
import { Profile } from '../database/entities/profile.entity';
import { RegisterDto, LoginDto, AuthResponseDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Profile)
    private profileRepository: Repository<Profile>,
    private jwtService: JwtService,
  ) {}

  async register(registerDto: RegisterDto): Promise<AuthResponseDto> {
    const { email, password, mobile_number } = registerDto;

    // Check if user already exists
    const existingUser = await this.userRepository.findOne({
      where: [
        { email: email.toLowerCase() },
        ...(mobile_number ? [{ mobile_number }] : []),
      ],
    });

    if (existingUser) {
      if (existingUser.email === email.toLowerCase()) {
        throw new ConflictException('Email already registered');
      }
      if (mobile_number && existingUser.mobile_number === mobile_number) {
        throw new ConflictException('Mobile number already registered');
      }
    }

    // Hash password
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Create user
    const user = this.userRepository.create({
      email: email.toLowerCase(),
      password_hash: passwordHash,
      mobile_number,
      is_verified: false,
      is_active: true,
    });

    const savedUser = await this.userRepository.save(user);

    // Create a basic profile for the new user
    const defaultUsername = `user_${savedUser.id.substring(0, 8)}`;
    const profile = this.profileRepository.create({
      username: defaultUsername,
      user_id: savedUser.id,
      preferences: {
        notifications_enabled: true,
        email_marketing: false,
        push_notifications: true,
        language: 'en',
        currency: 'INR',
      },
      last_active_at: new Date(),
    });

    await this.profileRepository.save(profile);

    // Generate JWT token
    const payload = { sub: savedUser.id, email: savedUser.email };
    const accessToken = this.jwtService.sign(payload);

    return {
      access_token: accessToken,
      user: {
        id: savedUser.id,
        email: savedUser.email,
        mobile_number: savedUser.mobile_number,
        is_verified: savedUser.is_verified,
        created_at: savedUser.created_at,
      },
    };
  }

  async login(loginDto: LoginDto): Promise<AuthResponseDto> {
    const { email, password } = loginDto;

    // Find user by email
    const user = await this.userRepository.findOne({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check if user is active
    if (!user.is_active) {
      throw new BadRequestException('Account is deactivated');
    }

    // Generate JWT token
    const payload = { sub: user.id, email: user.email };
    const accessToken = this.jwtService.sign(payload);

    return {
      access_token: accessToken,
      user: {
        id: user.id,
        email: user.email,
        mobile_number: user.mobile_number,
        is_verified: user.is_verified,
        created_at: user.created_at,
      },
    };
  }

  async validateUser(userId: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id: userId, is_active: true },
    });

    if (!user) {
      throw new UnauthorizedException('User not found or inactive');
    }

    return user;
  }

  async refreshToken(userId: string): Promise<{ access_token: string }> {
    const user = await this.validateUser(userId);
    
    const payload = { sub: user.id, email: user.email };
    const accessToken = this.jwtService.sign(payload);

    return { access_token: accessToken };
  }
}
