import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  ParseIntPipe,
  DefaultValuePipe
} from '@nestjs/common';
import { ListingsService } from './listings.service';
import { CreateListingDto, UpdateListingDto, ListingSearchDto } from './dto/listing.dto';
import { ListingStatus } from '../database/entities/listing.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Public } from '../auth/decorators/public.decorator';

@Controller('listings')
export class ListingsController {
  constructor(private readonly listingsService: ListingsService) {}

  // Protected endpoints (require authentication)
  @UseGuards(JwtAuthGuard)
  @Post()
  async createListing(
    @Body() createListingDto: CreateListingDto,
    @Request() req
  ) {
    return this.listingsService.createListing(createListingDto, req.user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getMyListings(
    @Request() req,
    @Query('status') status?: ListingStatus
  ) {
    return this.listingsService.getMyListings(req.user.id, status);
  }

  @UseGuards(JwtAuthGuard)
  @Put('me/:id')
  async updateMyListing(
    @Param('id') id: string,
    @Body() updateListingDto: UpdateListingDto,
    @Request() req
  ) {
    return this.listingsService.updateListing(id, updateListingDto, req.user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Delete('me/:id')
  async deleteMyListing(
    @Param('id') id: string,
    @Request() req
  ) {
    await this.listingsService.deleteListing(id, req.user.id);
    return { message: 'Listing deleted successfully' };
  }

  @UseGuards(JwtAuthGuard)
  @Post('me/:id/sold')
  async markMyListingAsSold(
    @Param('id') id: string,
    @Request() req
  ) {
    return this.listingsService.markAsSold(id, req.user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me/analytics')
  async getMyListingAnalytics(@Request() req) {
    return this.listingsService.getListingAnalytics(req.user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/like')
  async likeListing(
    @Param('id') id: string,
    @Request() req
  ) {
    await this.listingsService.likeListing(id, req.user.id);
    return { message: 'Listing liked successfully' };
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/unlike')
  async unlikeListing(
    @Param('id') id: string,
    @Request() req
  ) {
    await this.listingsService.unlikeListing(id, req.user.id);
    return { message: 'Listing unliked successfully' };
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/save')
  async saveListing(
    @Param('id') id: string,
    @Request() req
  ) {
    await this.listingsService.saveListing(id, req.user.id);
    return { message: 'Listing saved successfully' };
  }

  // Public endpoints (no authentication required)
  @Public()
  @Get()
  async searchListings(@Query() searchDto: ListingSearchDto) {
    return this.listingsService.searchListings(searchDto);
  }

  @Public()
  @Get('featured')
  async getFeaturedListings(
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number
  ) {
    return this.listingsService.getFeaturedListings(limit);
  }

  @Public()
  @Get('trending')
  async getTrendingListings(
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number
  ) {
    return this.listingsService.getTrendingListings(limit);
  }

  @Public()
  @Get('category/:category')
  async getListingsByCategory(
    @Param('category') category: string,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number
  ) {
    return this.listingsService.getListingsByCategory(category, limit);
  }

  @Public()
  @Get('seller/:sellerId')
  async getListingsBySeller(
    @Param('sellerId') sellerId: string,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number
  ) {
    return this.listingsService.getListingsBySeller(sellerId, limit);
  }

  @Public()
  @Get(':id')
  async getListingById(@Param('id') id: string) {
    return this.listingsService.getListingById(id);
  }

  // Admin endpoints (for future implementation)
  @UseGuards(JwtAuthGuard)
  @Post('admin/feature/:id')
  async featureListing(
    @Param('id') id: string,
    @Request() req
  ) {
    // TODO: Implement admin feature listing
    // Check if user has admin role
    return { message: 'Listing featured successfully' };
  }

  @UseGuards(JwtAuthGuard)
  @Post('admin/verify/:id')
  async verifyListing(
    @Param('id') id: string,
    @Request() req
  ) {
    // TODO: Implement admin verify listing
    // Check if user has admin role
    return { message: 'Listing verified successfully' };
  }

  @UseGuards(JwtAuthGuard)
  @Post('admin/premium/:id')
  async makePremiumListing(
    @Param('id') id: string,
    @Request() req
  ) {
    // TODO: Implement admin premium listing
    // Check if user has admin role
    return { message: 'Listing made premium successfully' };
  }

  // Utility endpoints
  @Public()
  @Get('categories/popular')
  async getPopularCategories() {
    // TODO: Implement popular categories based on listing count
    return [
      'western-wear',
      'ethnic-wear',
      'vintage',
      'accessories',
      'footwear',
      'jewelry',
      'bags',
      'dresses',
      'tops',
      'bottoms'
    ];
  }

  @Public()
  @Get('brands/popular')
  async getPopularBrands() {
    // TODO: Implement popular brands based on listing count
    return [
      'Zara',
      'H&M',
      'Forever 21',
      'Mango',
      'Bershka',
      'Pull&Bear',
      'Local Artisans',
      'Handmade',
      'Vintage',
      'Custom'
    ];
  }

  @Public()
  @Get('sizes/available')
  async getAvailableSizes() {
    return [
      'XS', 'S', 'M', 'L', 'XL', 'XXL',
      '32', '34', '36', '38', '40', '42', '44',
      '6', '7', '8', '9', '10', '11',
      'Free Size', 'One Size'
    ];
  }

  @Public()
  @Get('conditions/available')
  async getAvailableConditions() {
    return [
      'new_with_tags',
      'new_without_tags',
      'excellent',
      'good',
      'fair',
      'poor'
    ];
  }

  @Public()
  @Get('types/available')
  async getAvailableTypes() {
    return [
      'sale',
      'rent',
      'exchange',
      'auction'
    ];
  }
}
