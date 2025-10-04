import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Profile } from '../database/entities/profile.entity';
import { User } from '../database/entities/user.entity';
import {
  CreateProfileDto,
  UpdateProfileDto,
  ProfileResponseDto,
} from './dto/profile.dto';

@Injectable()
export class ProfilesService {
  constructor(
    @InjectRepository(Profile)
    private profileRepository: Repository<Profile>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async createProfile(
    userId: string,
    createProfileDto: CreateProfileDto,
  ): Promise<ProfileResponseDto> {
    // Check if user already has a profile
    const existingProfile = await this.profileRepository.findOne({
      where: { user_id: userId },
    });

    if (existingProfile) {
      throw new ConflictException('User already has a profile');
    }

    // Check if username is already taken
    const usernameExists = await this.profileRepository.findOne({
      where: { username: createProfileDto.username },
    });

    if (usernameExists) {
      throw new ConflictException('Username is already taken');
    }

    // Get user details
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Create profile with default values
    const profile = this.profileRepository.create({
      ...createProfileDto,
      user_id: userId,
      preferences: {
        notifications_enabled: true,
        email_marketing: false,
        push_notifications: true,
        language: 'en',
        currency: 'INR',
        ...createProfileDto.preferences,
      },
      last_active_at: new Date(),
    });

    const savedProfile = await this.profileRepository.save(profile);

    return this.mapToResponseDto(savedProfile, user);
  }

  async getProfileByUsername(username: string): Promise<ProfileResponseDto> {
    const profile = await this.profileRepository.findOne({
      where: { username },
      relations: ['user'],
    });

    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    return this.mapToResponseDto(profile, profile.user);
  }

  async getProfileByUserId(userId: string): Promise<ProfileResponseDto> {
    const profile = await this.profileRepository.findOne({
      where: { user_id: userId },
      relations: ['user'],
    });

    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    return this.mapToResponseDto(profile, profile.user);
  }

  async getMyProfile(userId: string): Promise<ProfileResponseDto> {
    const profile = await this.profileRepository.findOne({
      where: { user_id: userId },
      relations: ['user'],
    });

    if (!profile) {
      throw new NotFoundException('Profile not found. Please create a profile first.');
    }

    return this.mapToResponseDto(profile, profile.user);
  }

  async updateProfile(
    userId: string,
    updateProfileDto: UpdateProfileDto,
  ): Promise<ProfileResponseDto> {
    const profile = await this.profileRepository.findOne({
      where: { user_id: userId },
      relations: ['user'],
    });

    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    // Check username uniqueness if it's being updated
    if (updateProfileDto.username && updateProfileDto.username !== profile.username) {
      const usernameExists = await this.profileRepository.findOne({
        where: { username: updateProfileDto.username },
      });

      if (usernameExists) {
        throw new ConflictException('Username is already taken');
      }
    }

    // Update profile
    Object.assign(profile, updateProfileDto);
    profile.last_active_at = new Date();

    const updatedProfile = await this.profileRepository.save(profile);

    return this.mapToResponseDto(updatedProfile, profile.user);
  }

  async deleteProfile(userId: string): Promise<void> {
    const profile = await this.profileRepository.findOne({
      where: { user_id: userId },
    });

    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    await this.profileRepository.remove(profile);
  }

  async searchProfiles(query: string, limit: number = 10): Promise<ProfileResponseDto[]> {
    const profiles = await this.profileRepository
      .createQueryBuilder('profile')
      .leftJoinAndSelect('profile.user', 'user')
      .where(
        'profile.username ILIKE :query OR profile.bio ILIKE :query',
        { query: `%${query}%` }
      )
      .andWhere('profile.is_verified_seller = :verified', { verified: true })
      .orderBy('profile.rating', 'DESC')
      .addOrderBy('profile.followers_count', 'DESC')
      .limit(limit)
      .getMany();

    return profiles.map(profile => this.mapToResponseDto(profile, profile.user));
  }

  async getTopSellers(limit: number = 10): Promise<ProfileResponseDto[]> {
    const profiles = await this.profileRepository
      .createQueryBuilder('profile')
      .leftJoinAndSelect('profile.user', 'user')
      .where('profile.is_verified_seller = :verified', { verified: true })
      .andWhere('profile.sold_items_count > :minSales', { minSales: 0 })
      .orderBy('profile.sold_items_count', 'DESC')
      .addOrderBy('profile.rating', 'DESC')
      .limit(limit)
      .getMany();

    return profiles.map(profile => this.mapToResponseDto(profile, profile.user));
  }

  async followUser(followerId: string, followingId: string): Promise<void> {
    if (followerId === followingId) {
      throw new BadRequestException('Cannot follow yourself');
    }

    // This would typically involve a separate followers table
    // For now, we'll just update the counts
    const [followerProfile, followingProfile] = await Promise.all([
      this.profileRepository.findOne({ where: { user_id: followerId } }),
      this.profileRepository.findOne({ where: { user_id: followingId } }),
    ]);

    if (!followerProfile || !followingProfile) {
      throw new NotFoundException('Profile not found');
    }

    // In a real implementation, you'd check if already following
    // and handle the relationship in a separate table
    followerProfile.following_count += 1;
    followingProfile.followers_count += 1;

    await Promise.all([
      this.profileRepository.save(followerProfile),
      this.profileRepository.save(followingProfile),
    ]);
  }

  async unfollowUser(followerId: string, followingId: string): Promise<void> {
    if (followerId === followingId) {
      throw new BadRequestException('Cannot unfollow yourself');
    }

    const [followerProfile, followingProfile] = await Promise.all([
      this.profileRepository.findOne({ where: { user_id: followerId } }),
      this.profileRepository.findOne({ where: { user_id: followingId } }),
    ]);

    if (!followerProfile || !followingProfile) {
      throw new NotFoundException('Profile not found');
    }

    // Ensure counts don't go below 0
    if (followerProfile.following_count > 0) {
      followerProfile.following_count -= 1;
    }
    if (followingProfile.followers_count > 0) {
      followingProfile.followers_count -= 1;
    }

    await Promise.all([
      this.profileRepository.save(followerProfile),
      this.profileRepository.save(followingProfile),
    ]);
  }

  async updateLastActive(userId: string): Promise<void> {
    const profile = await this.profileRepository.findOne({
      where: { user_id: userId },
    });

    if (profile) {
      profile.last_active_at = new Date();
      await this.profileRepository.save(profile);
    }
  }

  async incrementListingsCount(userId: string): Promise<void> {
    const profile = await this.profileRepository.findOne({
      where: { user_id: userId },
    });

    if (profile) {
      profile.listings_count += 1;
      await this.profileRepository.save(profile);
    }
  }

  async incrementSoldItemsCount(userId: string): Promise<void> {
    const profile = await this.profileRepository.findOne({
      where: { user_id: userId },
    });

    if (profile) {
      profile.sold_items_count += 1;
      await this.profileRepository.save(profile);
    }
  }

  private mapToResponseDto(profile: Profile, user: User): ProfileResponseDto {
    return {
      id: profile.id,
      username: profile.username,
      bio: profile.bio,
      profile_image_url: profile.profile_image_url,
      cover_image_url: profile.cover_image_url,
      social_links: profile.social_links,
      preferences: profile.preferences,
      location: profile.location,
      date_of_birth: profile.date_of_birth,
      gender: profile.gender,
      style_preferences: profile.style_preferences,
      followers_count: profile.followers_count,
      following_count: profile.following_count,
      listings_count: profile.listings_count,
      sold_items_count: profile.sold_items_count,
      rating: profile.rating,
      is_verified_seller: profile.is_verified_seller,
      is_featured_seller: profile.is_featured_seller,
      last_active_at: profile.last_active_at,
      created_at: profile.created_at,
      updated_at: profile.updated_at,
      user: {
        id: user.id,
        email: user.email,
        mobile_number: user.mobile_number,
        is_verified: user.is_verified,
      },
    };
  }
}
