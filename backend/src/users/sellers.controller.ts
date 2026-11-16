import { Controller, Get, Put, Param, Body, UseGuards, Request, Query, NotFoundException } from '@nestjs/common';
import { isDeletedUser } from './account.service';
import { StoresService } from './stores.service';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { SellerStatsService } from './seller-stats.service';
import { JwtGuard } from '../auth/jwt.guard';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Listing } from '../listings/listing.entity';

@ApiTags('Sellers')
@Controller('sellers')
export class SellersController {
  constructor(
    private usersService: UsersService,
    private sellerStatsService: SellerStatsService,
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
    private storesService: StoresService,
  ) {}

  @Get('stores')
  @ApiOperation({ summary: 'Shops and dealers: sellers with several live ads, verified or premium' })
  async getStores(@Query('emirate') emirate?: string, @Query('category') category?: string, @Query('q') q?: string) {
    return { success: true, data: await this.storesService.list({ emirate, category, q }), timestamp: new Date() };
  }

  @Get(':sellerId')
  @ApiOperation({ summary: 'Get seller profile' })
  async getSellerProfile(@Param('sellerId') sellerId: string) {
    const id = parseInt(sellerId);
    if (!Number.isInteger(id) || id <= 0) throw new NotFoundException('Seller not found');
    const [user, listings, stats] = await Promise.all([
      this.usersService.findById(id),
      this.listingsRepository.find({ where: { userId: parseInt(sellerId), status: In(['active', 'reserved']) } }),
      this.sellerStatsService.getSellerStats(parseInt(sellerId)),
    ]);

    if (isDeletedUser(user)) throw new NotFoundException('Seller not found');
    return {
      success: true,
      data: {
        id: user.id,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        sellerBio: user.sellerBio,
        sellerScore: user.sellerScore,
        responseRate: stats.responseRate,
        avgResponseTime: user.avgResponseTimeMinutes,
        premiumTier: user.premiumTier,
        profileVerified: user.profileVerified,
        listingsCount: listings.length,
        joinedAt: user.createdAt,
      },
      timestamp: new Date(),
    };
  }

  @Put('profile')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update seller profile' })
  async updateProfile(
    @Body() body: { displayName?: string; sellerBio?: string; avatarUrl?: string },
    @Request() req: any,
  ) {
    const updated = await this.usersService.updateUser(req.user.id, body);
    return {
      success: true,
      data: {
        id: updated.id,
        displayName: updated.displayName,
        sellerBio: updated.sellerBio,
        avatarUrl: updated.avatarUrl,
      },
      timestamp: new Date(),
    };
  }

  @Get(':sellerId/listings')
  @ApiOperation({ summary: 'Get seller listings' })
  async getSellerListings(
    @Param('sellerId') sellerId: string,
    @Query('page') page = '1',
    @Query('limit') limit = '12',
  ) {
    // Clamp paging so one request cannot ask for an unbounded result set.
    const pageNum = Math.min(Math.max(parseInt(page, 10) || 1, 1), 10000);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 12, 1), 60);
    const [listings, total] = await this.listingsRepository.findAndCount({
      where: { userId: parseInt(sellerId) || 0, status: In(['active', 'reserved']) },
      relations: ['images'],
      order: { publishedAt: 'DESC' },
      skip: (pageNum - 1) * limitNum,
      take: limitNum,
    });

    return {
      success: true,
      data: listings,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
      timestamp: new Date(),
    };
  }
}
