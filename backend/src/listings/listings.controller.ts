import { StorageService } from '../storage/storage.service';
import { ATTRIBUTE_FILTER_KEYS } from './listing-attributes';
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  UseInterceptors,
  Request,
  BadRequestException,
  ForbiddenException,
  ParseFloatPipe,
  ParseIntPipe,
  UploadedFiles,
  UploadedFile,
  Response,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { ListingsService } from './listings.service';
import { GeocodingService } from './geocoding.service';
import { ImageUploadService } from './image-upload.service';
import { CsvImportService } from './csv-import.service';
import { BatchOperationsService } from './batch-operations.service';
import { JwtGuard } from '../auth/jwt.guard';

@ApiTags('Listings')
@Controller('listings')
export class ListingsController {
  constructor(
    private listingsService: ListingsService,
    private geocodingService: GeocodingService,
    private imageUploadService: ImageUploadService,
    private storage: StorageService,
    private csvImportService: CsvImportService,
    private batchOperationsService: BatchOperationsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List active listings with filters' })
  async getListings(
    @Query('category') category?: string,
    @Query('subcategory') subcategory?: string,
    @Query('emirate') emirate?: string,
    @Query('community') community?: string,
    @Query('priceMin') priceMin?: string,
    @Query('priceMax') priceMax?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('q') q?: string,
    @Query('sort') sort?: string,
    @Query('condition') condition?: string,
    @Query('postedWithin') postedWithin?: string,
    @Query('hasPhotos') hasPhotos?: string,
    @Query('free') free?: string,
    @Query('priceDropped') priceDropped?: string,
    @Query() all: Record<string, string> = {},
  ) {
    const filters = {
      category,
      subcategory,
      emirate,
      community,
      priceMin: priceMin ? parseFloat(priceMin) : undefined,
      priceMax: priceMax ? parseFloat(priceMax) : undefined,
      q,
      sort,
      condition,
      postedWithin,
      hasPhotos: hasPhotos === '1' || hasPhotos === 'true',
      free: free === '1' || free === 'true',
      priceDropped: priceDropped === '1' || priceDropped === 'true',
      // Motors and property filters; validated in listing-attributes.ts.
      ...Object.fromEntries(ATTRIBUTE_FILTER_KEYS.filter((k) => all[k] !== undefined).map((k) => [k, all[k]])),
    };

    // Clamp paging so a single request cannot ask for an unbounded result set.
    const pageNum = Math.min(Math.max(parseInt(page ?? '', 10) || 1, 1), 10000);
    const limitNum = Math.min(Math.max(parseInt(limit ?? '', 10) || 20, 1), 100);
    const result = await this.listingsService.findAll(filters, pageNum, limitNum);

    return {
      success: true,
      data: result.data,
      pagination: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        pages: result.pages,
      },
      timestamp: new Date(),
    };
  }

  @Get('slug/:slug')
  @ApiOperation({ summary: 'Get listing by slug' })
  async getBySlug(@Param('slug') slug: string) {
    const listing = await this.listingsService.findBySlug(slug);
    return {
      success: true,
      data: listing,
      timestamp: new Date(),
    };
  }

  @Get('mine')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List all of the signed-in user\'s listings, any status' })
  async getMine(@Request() req: any) {
    const listings = await this.listingsService.findByUser(req.user.id);
    return { success: true, data: listings, timestamp: new Date() };
  }

  @Post(':id/view')
  @ApiOperation({ summary: 'Record a view of a listing' })
  async recordView(@Param('id') id: string) {
    await this.listingsService.recordView(parseInt(id));
    return { success: true, timestamp: new Date() };
  }

  // Declared before ':id' so "nearby" is not read as a listing id.
  @Get('nearby')
  @ApiOperation({ summary: 'Get listings within radius (spatial search)' })
  async getNearbyListings(
    @Query('lat', new ParseFloatPipe()) lat: number,
    @Query('lng', new ParseFloatPipe()) lng: number,
    @Query('radius', new ParseIntPipe({ optional: true })) radius: number = 5,
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 20,
  ) {
    const listings = await this.listingsService.findAll({}, 1, 1000);
    const nearby = await this.geocodingService.searchNearby(
      lat,
      lng,
      radius,
      listings.data,
    );
    return {
      success: true,
      data: nearby.slice(0, limit),
      count: nearby.length,
      timestamp: new Date(),
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get listing by ID' })
  async getListing(@Param('id') id: string) {
    const listing = await this.listingsService.findById(parseInt(id));
    return {
      success: true,
      data: listing,
      timestamp: new Date(),
    };
  }

  @Post()
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create new listing (authenticated)' })
  async createListing(@Body() createData: any, @Request() req: any) {
    if (!createData.title || !createData.category || !createData.emirate) {
      throw new BadRequestException(
        'Title, category, and emirate are required',
      );
    }

    const listing = await this.listingsService.create(req.user.id, createData);
    return {
      success: true,
      data: listing,
      timestamp: new Date(),
    };
  }

  @Put(':id')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update listing (authenticated)' })
  async updateListing(
    @Param('id') id: string,
    @Body() updateData: any,
    @Request() req: any,
  ) {
    const listing = await this.listingsService.update(
      parseInt(id),
      req.user.id,
      updateData,
    );
    return {
      success: true,
      data: listing,
      timestamp: new Date(),
    };
  }

  @Delete(':id')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete listing (authenticated)' })
  async deleteListing(@Param('id') id: string, @Request() req: any) {
    const photos = await this.listingsService.delete(parseInt(id), req.user.id);
    // Free the storage in the background; a failure here must not undo the deletion.
    void Promise.all(photos.map((url) => this.storage.remove(url)));
    return {
      success: true,
      data: { id: parseInt(id) },
      timestamp: new Date(),
    };
  }

  @Post(':id/publish')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Publish listing (authenticated)' })
  async publishListing(@Param('id') id: string, @Request() req: any) {
    const listing = await this.listingsService.publish(parseInt(id), req.user.id);
    return {
      success: true,
      data: listing,
      timestamp: new Date(),
    };
  }

  @Put(':id/pause')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Pause active listing (authenticated)' })
  async pauseListing(@Param('id') id: string, @Request() req: any) {
    const listing = await this.listingsService.pause(parseInt(id), req.user.id);
    return {
      success: true,
      data: listing,
      timestamp: new Date(),
    };
  }

  @Put(':id/reserve')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mark own active listing as reserved (authenticated)' })
  async reserveListing(@Param('id') id: string, @Request() req: any) {
    return { success: true, data: await this.listingsService.setReserved(parseInt(id), req.user.id, true), timestamp: new Date() };
  }

  @Put(':id/unreserve')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Release own reserved listing back to active (authenticated)' })
  async unreserveListing(@Param('id') id: string, @Request() req: any) {
    return { success: true, data: await this.listingsService.setReserved(parseInt(id), req.user.id, false), timestamp: new Date() };
  }

  @Put(':id/bump')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Move own active listing back to the top (free, once every 7 days)' })
  async bumpListing(@Param('id') id: string, @Request() req: any) {
    const listing = await this.listingsService.bump(parseInt(id), req.user.id);
    return { success: true, data: listing, timestamp: new Date() };
  }

  @Put(':id/mark-sold')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mark own active or paused listing as sold (authenticated)' })
  async markSold(@Param('id') id: string, @Request() req: any) {
    const listing = await this.listingsService.markSold(parseInt(id), req.user.id);
    return {
      success: true,
      data: listing,
      timestamp: new Date(),
    };
  }

  @Put(':id/resume')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Resume paused listing (authenticated)' })
  async resumeListing(@Param('id') id: string, @Request() req: any) {
    const listing = await this.listingsService.resume(parseInt(id), req.user.id);
    return {
      success: true,
      data: listing,
      timestamp: new Date(),
    };
  }

  @Post(':id/duplicate')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Duplicate listing (authenticated)' })
  async duplicateListing(@Param('id') id: string, @Request() req: any) {
    const listing = await this.listingsService.duplicateListing(parseInt(id), req.user.id);
    return {
      success: true,
      data: listing,
      timestamp: new Date(),
    };
  }

  // Must stay above POST :id/images, or Express matches "upload" as an :id and ParseIntPipe rejects it.
  @Post('upload/images')
  @UseGuards(JwtGuard)
  // Size cap here so oversized uploads are refused before they fill memory.
  @UseInterceptors(FilesInterceptor('files', 10, { limits: { fileSize: 6 * 1024 * 1024, files: 10 } }))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload multiple images (authenticated)' })
  async uploadImages(@UploadedFiles() files: Express.Multer.File[]) {
    if (!files || files.length === 0) {
      throw new BadRequestException('No files provided');
    }

    await this.imageUploadService.validateMultipleImages(files);

    const images = [];
    for (const file of files) {
      const compressed = await this.imageUploadService.validateAndCompressImage(file);
      const urls = await this.imageUploadService.saveImages(compressed);
      images.push({
        id: compressed.id,
        fullUrl: urls.fullUrl,
        thumbnailUrl: urls.thumbnailUrl,
        sizeBytes: compressed.sizeBytes,
        uploadedAt: new Date(),
      });
    }

    return {
      success: true,
      data: { images },
      timestamp: new Date(),
    };
  }

  @Post(':id/images')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add image to listing (authenticated)' })
  async addImage(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { imageUrl?: string; thumbnailUrl?: string; imageBase64?: string },
    @Request() req: any,
  ) {
    if (body?.imageBase64) {
      const image = await this.listingsService.addImageWithCompression(
        id,
        req.user.id,
        body.imageBase64,
      );
      return {
        success: true,
        data: image,
        timestamp: new Date(),
      };
    }

    const image = await this.listingsService.addImage(
      id,
      req.user.id,
      body?.imageUrl as string,
      body?.thumbnailUrl as string,
    );
    return {
      success: true,
      data: image,
      timestamp: new Date(),
    };
  }

  @Get(':id/coordinates')
  @ApiOperation({ summary: 'Get listing coordinates' })
  async getCoordinates(@Param('id', new ParseIntPipe()) id: number) {
    const listing = await this.listingsService.findById(id);
    return {
      success: true,
      data: {
        id: listing.id,
        coordinates: listing.getCoordinates(),
        address: listing.addressGeo,
      },
      timestamp: new Date(),
    };
  }

  @Get(':id/price-history')
  @ApiOperation({ summary: 'Get listing price history' })
  async getPriceHistory(@Param('id', new ParseIntPipe()) id: number) {
    const history = await this.listingsService.getPriceHistory(id);
    return {
      success: true,
      data: history,
      timestamp: new Date(),
    };
  }

  @Post('geocode')
  @ApiOperation({ summary: 'Forward geocode address' })
  async geocodeAddress(@Body() body: { address: string }) {
    const result = await this.geocodingService.forwardGeocode(body.address);
    return {
      success: !!result,
      data: result,
      timestamp: new Date(),
    };
  }

  @Get('import/csv/template')
  @ApiOperation({ summary: 'Download CSV import template' })
  async getCsvTemplate(@Response() res: any) {
    const template = this.csvImportService.generateTemplate();
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=listings-template.csv');
    res.send(template);
  }

  @Post('import/csv')
  @UseGuards(JwtGuard)
  @UseInterceptors(FileInterceptor('file'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Import listings from CSV (authenticated)' })
  async importCsv(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: { fieldMapping?: string; imageIds?: string },
    @Request() req: any,
  ) {
    if (!file) {
      throw new BadRequestException('No CSV file provided');
    }

    if (file.mimetype !== 'text/csv' && !file.originalname.endsWith('.csv')) {
      throw new BadRequestException('File must be CSV format');
    }

    const fieldMapping = body.fieldMapping
      ? JSON.parse(body.fieldMapping)
      : {
          title: 'title',
          category: 'category',
          price: 'price',
          description: 'description',
          condition: 'condition',
          location: 'location',
          phone: 'phone',
          whatsapp_enabled: 'whatsapp_enabled',
        };

    const imageIds = body.imageIds
      ? body.imageIds.split(',').map((id) => parseInt(id))
      : [];

    const result = await this.csvImportService.importListings(
      file.buffer,
      req.user.id,
      fieldMapping,
      imageIds,
    );

    return {
      success: true,
      data: result,
      timestamp: new Date(),
    };
  }

  @Post('batch/edit')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Batch edit multiple listings (authenticated)' })
  async batchEdit(
    @Body() body: { listingIds: number[]; updates: any },
    @Request() req: any,
  ) {
    const result = await this.batchOperationsService.batchEdit(
      body.listingIds,
      body.updates,
      req.user.id,
    );
    return {
      success: true,
      data: result,
      timestamp: new Date(),
    };
  }

  @Post('batch/feature')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Batch feature multiple listings (authenticated)' })
  async batchFeature(
    @Body() body: { listingIds: number[]; tier: 'free' | 'premium' },
    @Request() req: any,
  ) {
    // Featuring isn't sold to sellers; bulk featuring is an admin tool.
    if (req.user?.role !== 'admin') throw new ForbiddenException('Admins only');
    const result = await this.batchOperationsService.batchFeature(
      body.listingIds,
      body.tier,
      req.user.id,
    );
    return {
      success: true,
      data: result,
      timestamp: new Date(),
    };
  }

  @Post('batch/delete')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Batch delete multiple listings (authenticated)' })
  async batchDelete(
    @Body() body: { listingIds: number[] },
    @Request() req: any,
  ) {
    const result = await this.batchOperationsService.batchDelete(
      body.listingIds,
      req.user.id,
    );
    return {
      success: true,
      data: result,
      timestamp: new Date(),
    };
  }

  @Post('batch/status')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Batch change status of multiple listings (authenticated)' })
  async batchStatus(
    @Body() body: { listingIds: number[]; status: 'active' | 'sold' | 'inactive' },
    @Request() req: any,
  ) {
    const result = await this.batchOperationsService.batchStatusChange(
      body.listingIds,
      body.status,
      req.user.id,
    );
    return {
      success: true,
      data: result,
      timestamp: new Date(),
    };
  }

  @Post('batch/renew')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Batch renew multiple listings (authenticated)' })
  async batchRenew(
    @Body() body: { listingIds: number[] },
    @Request() req: any,
  ) {
    const result = await this.batchOperationsService.batchRenew(
      body.listingIds,
      req.user.id,
    );
    return {
      success: true,
      data: result,
      timestamp: new Date(),
    };
  }
}
