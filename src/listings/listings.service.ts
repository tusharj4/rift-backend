import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike, In, Between, MoreThan, LessThan } from 'typeorm';
import { Listing, ListingStatus, ListingCondition, ListingType } from '../database/entities/listing.entity';
import { User } from '../database/entities/user.entity';
import { Profile } from '../database/entities/profile.entity';
import { CreateListingDto, UpdateListingDto, ListingResponseDto, ListingSearchDto, ListingAnalyticsDto } from './dto/listing.dto';

@Injectable()
export class ListingsService {
  constructor(
    @InjectRepository(Listing)
    private readonly listingRepository: Repository<Listing>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Profile)
    private readonly profileRepository: Repository<Profile>,
  ) {}

  async createListing(createListingDto: CreateListingDto, sellerId: string): Promise<ListingResponseDto> {
    // Validate seller exists
    const seller = await this.userRepository.findOne({ where: { id: sellerId } });
    if (!seller) {
      throw new NotFoundException('Seller not found');
    }

    // Get seller profile for additional info
    const sellerProfile = await this.profileRepository.findOne({ where: { user_id: sellerId } });
    if (!sellerProfile) {
      throw new NotFoundException('Seller profile not found');
    }

    // Create listing with seller info
    const listing = this.listingRepository.create({
      ...createListingDto,
      seller_id: sellerId,
      seller_info: {
        seller_id: sellerId,
        seller_name: sellerProfile.username,
        seller_rating: sellerProfile.rating || 0,
        seller_verified: sellerProfile.is_verified_seller,
        seller_location: sellerProfile.location?.city || 'Unknown',
        response_time: 'Within 24 hours'
      },
      engagement_metrics: {
        views_count: 0,
        likes_count: 0,
        shares_count: 0,
        saves_count: 0,
        inquiries_count: 0
      },
      pricing_details: {
        currency: 'INR',
        negotiable: createListingDto.pricing_details?.negotiable || false,
        ...createListingDto.pricing_details
      },
      shipping: {
        free_shipping: createListingDto.shipping?.free_shipping || false,
        shipping_methods: createListingDto.shipping?.shipping_methods || ['Standard Delivery'],
        ...createListingDto.shipping
      },
      seo_data: {
        meta_title: createListingDto.title,
        meta_description: createListingDto.description.substring(0, 160),
        keywords: [...(createListingDto.categories || []), ...(createListingDto.tags || [])],
        ...createListingDto.seo_data
      }
    } as any);

    const savedListing = await this.listingRepository.save(listing);
    
    // Update seller's listings count
    await this.profileRepository.increment({ user_id: sellerId }, 'listings_count', 1);

    return this.mapToResponseDto(savedListing as unknown as Listing);
  }

  async getListingById(id: string): Promise<ListingResponseDto> {
    const listing = await this.listingRepository.findOne({
      where: { id },
      relations: ['seller']
    });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    // Increment view count
    await this.incrementViews(id);

    return this.mapToResponseDto(listing);
  }

  async getMyListings(sellerId: string, status?: ListingStatus): Promise<ListingResponseDto[]> {
    const whereClause: any = { seller_id: sellerId };
    if (status) {
      whereClause.status = status;
    }

    const listings = await this.listingRepository.find({
      where: whereClause,
      order: { created_at: 'DESC' }
    });

    return listings.map(listing => this.mapToResponseDto(listing));
  }

  async updateListing(id: string, updateListingDto: UpdateListingDto, sellerId: string): Promise<ListingResponseDto> {
    const listing = await this.listingRepository.findOne({
      where: { id, seller_id: sellerId }
    });

    if (!listing) {
      throw new NotFoundException('Listing not found or access denied');
    }

    if (listing.status === ListingStatus.SOLD) {
      throw new BadRequestException('Cannot update sold listing');
    }

    // Update listing
    Object.assign(listing, updateListingDto);
    listing.last_updated_at = new Date();

    const updatedListing = await this.listingRepository.save(listing);
    return this.mapToResponseDto(updatedListing);
  }

  async deleteListing(id: string, sellerId: string): Promise<void> {
    const listing = await this.listingRepository.findOne({
      where: { id, seller_id: sellerId }
    });

    if (!listing) {
      throw new NotFoundException('Listing not found or access denied');
    }

    if (listing.status === ListingStatus.SOLD) {
      throw new BadRequestException('Cannot delete sold listing');
    }

    await this.listingRepository.remove(listing);
    
    // Decrement seller's listings count
    await this.profileRepository.increment({ user_id: sellerId }, 'listings_count', -1);
  }

  async searchListings(searchDto: ListingSearchDto): Promise<ListingResponseDto[]> {
    const {
      q,
      categories,
      brands,
      sizes,
      colors,
      condition,
      listing_type,
      min_price,
      max_price,
      location,
      free_shipping,
      negotiable,
      sort_by = 'created_at',
      sort_order = 'desc',
      limit = 20,
      offset = 0
    } = searchDto;

    const queryBuilder = this.listingRepository
      .createQueryBuilder('listing')
      .leftJoinAndSelect('listing.seller', 'seller')
      .where('listing.status = :status', { status: ListingStatus.ACTIVE });

    // Text search
    if (q) {
      queryBuilder.andWhere(
        '(listing.title ILIKE :q OR listing.description ILIKE :q OR listing.tags @> ARRAY[:q])',
        { q: `%${q}%` }
      );
    }

    // Category filter
    if (categories && categories.length > 0) {
      queryBuilder.andWhere('listing.categories && ARRAY[:...categories]', { categories });
    }

    // Brand filter
    if (brands && brands.length > 0) {
      queryBuilder.andWhere('listing.brands && ARRAY[:...brands]', { brands });
    }

    // Size filter
    if (sizes && sizes.length > 0) {
      queryBuilder.andWhere('listing.sizes && ARRAY[:...sizes]', { sizes });
    }

    // Color filter
    if (colors && colors.length > 0) {
      queryBuilder.andWhere('listing.colors && ARRAY[:...colors]', { colors });
    }

    // Condition filter
    if (condition) {
      queryBuilder.andWhere('listing.condition = :condition', { condition });
    }

    // Listing type filter
    if (listing_type) {
      queryBuilder.andWhere('listing.listing_type = :listing_type', { listing_type });
    }

    // Price range filter
    if (min_price !== undefined || max_price !== undefined) {
      if (min_price !== undefined && max_price !== undefined) {
        queryBuilder.andWhere('listing.price BETWEEN :min_price AND :max_price', { min_price, max_price });
      } else if (min_price !== undefined) {
        queryBuilder.andWhere('listing.price >= :min_price', { min_price });
      } else if (max_price !== undefined) {
        queryBuilder.andWhere('listing.price <= :max_price', { max_price });
      }
    }

    // Location filter
    if (location) {
      queryBuilder.andWhere(
        'listing.location->>\'city\' ILIKE :location OR listing.location->>\'state\' ILIKE :location',
        { location: `%${location}%` }
      );
    }

    // Free shipping filter
    if (free_shipping !== undefined) {
      queryBuilder.andWhere('listing.shipping->>\'free_shipping\' = :free_shipping', { free_shipping });
    }

    // Negotiable filter
    if (negotiable !== undefined) {
      queryBuilder.andWhere('listing.pricing_details->>\'negotiable\' = :negotiable', { negotiable });
    }

    // Sorting
    const sortField = sort_by === 'views_count' ? 'listing.engagement_metrics->>\'views_count\'' :
                     sort_by === 'likes_count' ? 'listing.engagement_metrics->>\'likes_count\'' :
                     `listing.${sort_by}`;
    
    queryBuilder.orderBy(sortField, sort_order.toUpperCase() as 'ASC' | 'DESC');

    // Pagination
    queryBuilder.limit(limit).offset(offset);

    const listings = await queryBuilder.getMany();
    return listings.map(listing => this.mapToResponseDto(listing));
  }

  async getFeaturedListings(limit: number = 10): Promise<ListingResponseDto[]> {
    const listings = await this.listingRepository.find({
      where: {
        is_featured: true,
        status: ListingStatus.ACTIVE
      },
      relations: ['seller'],
      order: { created_at: 'DESC' },
      take: limit
    });

    return listings.map(listing => this.mapToResponseDto(listing));
  }

  async getTrendingListings(limit: number = 10): Promise<ListingResponseDto[]> {
    const listings = await this.listingRepository
      .createQueryBuilder('listing')
      .leftJoinAndSelect('listing.seller', 'seller')
      .where('listing.status = :status', { status: ListingStatus.ACTIVE })
      .orderBy('listing.engagement_metrics->>\'views_count\'', 'DESC')
      .addOrderBy('listing.engagement_metrics->>\'likes_count\'', 'DESC')
      .limit(limit)
      .getMany();

    return listings.map(listing => this.mapToResponseDto(listing));
  }

  async getListingsByCategory(category: string, limit: number = 20): Promise<ListingResponseDto[]> {
    const listings = await this.listingRepository.find({
      where: {
        categories: In([category]),
        status: ListingStatus.ACTIVE
      },
      relations: ['seller'],
      order: { created_at: 'DESC' },
      take: limit
    });

    return listings.map(listing => this.mapToResponseDto(listing));
  }

  async getListingsBySeller(sellerId: string, limit: number = 20): Promise<ListingResponseDto[]> {
    const listings = await this.listingRepository.find({
      where: {
        seller_id: sellerId,
        status: ListingStatus.ACTIVE
      },
      relations: ['seller'],
      order: { created_at: 'DESC' },
      take: limit
    });

    return listings.map(listing => this.mapToResponseDto(listing));
  }

  async likeListing(id: string, userId: string): Promise<void> {
    const listing = await this.listingRepository.findOne({ where: { id } });
    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    // Increment likes count
    await this.listingRepository
      .createQueryBuilder()
      .update(Listing)
      .set({
        engagement_metrics: () => `jsonb_set(
          COALESCE(engagement_metrics, '{}'::jsonb),
          '{likes_count}',
          COALESCE((engagement_metrics->>'likes_count')::int, 0) + 1
        )`
      })
      .where('id = :id', { id })
      .execute();
  }

  async unlikeListing(id: string, userId: string): Promise<void> {
    const listing = await this.listingRepository.findOne({ where: { id } });
    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    // Decrement likes count (ensure it doesn't go below 0)
    await this.listingRepository
      .createQueryBuilder()
      .update(Listing)
      .set({
        engagement_metrics: () => `jsonb_set(
          COALESCE(engagement_metrics, '{}'::jsonb),
          '{likes_count}',
          GREATEST(COALESCE((engagement_metrics->>'likes_count')::int, 0) - 1, 0)
        )`
      })
      .where('id = :id', { id })
      .execute();
  }

  async saveListing(id: string, userId: string): Promise<void> {
    const listing = await this.listingRepository.findOne({ where: { id } });
    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    // Increment saves count
    await this.listingRepository
      .createQueryBuilder()
      .update(Listing)
      .set({
        engagement_metrics: () => `jsonb_set(
          COALESCE(engagement_metrics, '{}'::jsonb),
          '{saves_count}',
          COALESCE((engagement_metrics->>'saves_count')::int, 0) + 1
        )`
      })
      .where('id = :id', { id })
      .execute();
  }

  async markAsSold(id: string, sellerId: string): Promise<ListingResponseDto> {
    const listing = await this.listingRepository.findOne({
      where: { id, seller_id: sellerId }
    });

    if (!listing) {
      throw new NotFoundException('Listing not found or access denied');
    }

    if (listing.status === ListingStatus.SOLD) {
      throw new BadRequestException('Listing is already marked as sold');
    }

    listing.status = ListingStatus.SOLD;
    listing.sold_at = new Date();
    listing.last_updated_at = new Date();

    const updatedListing = await this.listingRepository.save(listing);
    
    // Update seller's sold items count
    await this.profileRepository.increment({ user_id: sellerId }, 'sold_items_count', 1);

    return this.mapToResponseDto(updatedListing);
  }

  async getListingAnalytics(sellerId: string): Promise<ListingAnalyticsDto> {
    const listings = await this.listingRepository.find({
      where: { seller_id: sellerId }
    });

    const totalListings = listings.length;
    const activeListings = listings.filter(l => l.status === ListingStatus.ACTIVE).length;
    const soldListings = listings.filter(l => l.status === ListingStatus.SOLD).length;

    const totalViews = listings.reduce((sum, l) => sum + (l.engagement_metrics?.views_count || 0), 0);
    const totalLikes = listings.reduce((sum, l) => sum + (l.engagement_metrics?.likes_count || 0), 0);
    const totalInquiries = listings.reduce((sum, l) => sum + (l.engagement_metrics?.inquiries_count || 0), 0);

    const totalRevenue = listings
      .filter(l => l.status === ListingStatus.SOLD)
      .reduce((sum, l) => sum + l.price, 0);

    const averagePrice = totalListings > 0 ? listings.reduce((sum, l) => sum + l.price, 0) / totalListings : 0;

    // Category distribution
    const categoryDistribution: Record<string, number> = {};
    listings.forEach(listing => {
      listing.categories?.forEach(category => {
        categoryDistribution[category] = (categoryDistribution[category] || 0) + 1;
      });
    });

    // Monthly stats (last 6 months)
    const monthlyStats = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const month = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthStart = new Date(month.getFullYear(), month.getMonth(), 1);
      const monthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 0);

      const monthListings = listings.filter(l => 
        l.created_at >= monthStart && l.created_at <= monthEnd
      );

      const monthSales = listings.filter(l => 
        l.sold_at && l.sold_at >= monthStart && l.sold_at <= monthEnd
      );

      const monthRevenue = monthSales.reduce((sum, l) => sum + l.price, 0);
      const monthViews = monthListings.reduce((sum, l) => sum + (l.engagement_metrics?.views_count || 0), 0);

      monthlyStats.push({
        month: month.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        new_listings: monthListings.length,
        sales: monthSales.length,
        revenue: monthRevenue,
        views: monthViews
      });
    }

    return {
      total_listings: totalListings,
      active_listings: activeListings,
      sold_listings: soldListings,
      total_views: totalViews,
      total_likes: totalLikes,
      total_inquiries: totalInquiries,
      average_price: Math.round(averagePrice * 100) / 100,
      total_revenue: totalRevenue,
      category_distribution: categoryDistribution,
      monthly_stats: monthlyStats
    };
  }

  async incrementViews(id: string): Promise<void> {
    await this.listingRepository
      .createQueryBuilder()
      .update(Listing)
      .set({
        engagement_metrics: () => `jsonb_set(
          COALESCE(engagement_metrics, '{}'::jsonb),
          '{views_count}',
          COALESCE((engagement_metrics->>'views_count')::int, 0) + 1
        )`,
        last_updated_at: new Date()
      })
      .where('id = :id', { id })
      .execute();
  }

  async incrementInquiries(id: string): Promise<void> {
    await this.listingRepository
      .createQueryBuilder()
      .update(Listing)
      .set({
        engagement_metrics: () => `jsonb_set(
          COALESCE(engagement_metrics, '{}'::jsonb),
          '{inquiries_count}',
          COALESCE((engagement_metrics->>'inquiries_count')::int, 0) + 1
        )`
      })
      .where('id = :id', { id })
      .execute();
  }

  private mapToResponseDto(listing: Listing): ListingResponseDto {
    return {
      id: listing.id,
      title: listing.title,
      description: listing.description,
      price: listing.price,
      original_price: listing.original_price,
      discounted_price: listing.discounted_price,
      status: listing.status,
      condition: listing.condition,
      listing_type: listing.listing_type,
      categories: listing.categories,
      tags: listing.tags,
      brands: listing.brands,
      sizes: listing.sizes,
      colors: listing.colors,
      measurements: listing.measurements,
      images: listing.images,
      location: listing.location,
      shipping: listing.shipping,
      pricing_details: listing.pricing_details,
      seller_info: listing.seller_info,
      engagement_metrics: listing.engagement_metrics,
      seo_data: listing.seo_data,
      is_featured: listing.is_featured,
      is_verified: listing.is_verified,
      is_premium: listing.is_premium,
      expires_at: listing.expires_at,
      sold_at: listing.sold_at,
      seller_id: listing.seller_id,
      created_at: listing.created_at,
      updated_at: listing.updated_at,
      last_updated_at: listing.last_updated_at,
      
      // Computed fields
      isExpired: listing.isExpired,
      isActive: listing.isActive,
      discountPercentage: listing.discountPercentage,
      primaryImage: listing.primaryImage,
      imageCount: listing.imageCount
    };
  }
}
