import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  addressSearchSchema,
  chowdeckCallbackSchema,
  connectChowdeckSchema,
  resolveAddressSchema,
  saveAddressSchema,
  updateChowdeckConnectionSchema,
  type AddressSearchQuery,
  type AddressSearchResponse,
  type ChowdeckCallbackRequest,
  type ChowdeckCallbackResponse,
  type ChowdeckConnectionResponse,
  type ConnectChowdeckRequest,
  type ConnectChowdeckResponse,
  type ResolveAddressRequest,
  type ResolveAddressResponse,
  type SavedAddressesResponse,
  type SaveAddressRequest,
  type SaveAddressResponse,
  type UpdateChowdeckConnectionRequest,
} from '@chowder/contracts';
import type { SessionUser } from '../common/common.types';
import { CurrentUser } from '../common/current-user.decorator';
import { ParseWithSchemaPipe } from '../common/parse-with-schema.pipe';
import { RequireProfileGuard } from '../profile/require-profile.guard';
import { AddressesService } from './addresses/addresses.service';
import { ChowdeckService } from './chowdeck.service';

// The user's own Chowdeck connection and addresses, always from the session user.
@Controller('chowdeck')
@UseGuards(RequireProfileGuard)
export class ChowdeckController {
  constructor(
    private readonly chowdeckService: ChowdeckService,
    private readonly addressesService: AddressesService,
  ) {}

  // From our database only: loading Profile never calls Chowdeck.
  @Get('connection')
  connection(
    @CurrentUser() user: SessionUser,
  ): Promise<ChowdeckConnectionResponse> {
    return this.chowdeckService.connection(user.id);
  }

  @Post('connect')
  @HttpCode(HttpStatus.OK)
  connect(
    @CurrentUser() user: SessionUser,
    @Body(new ParseWithSchemaPipe(connectChowdeckSchema))
    body: ConnectChowdeckRequest,
  ): Promise<ConnectChowdeckResponse> {
    return this.chowdeckService.connect(user.id, body.returnTo);
  }

  @Post('callback')
  @HttpCode(HttpStatus.OK)
  callback(
    @CurrentUser() user: SessionUser,
    @Body(new ParseWithSchemaPipe(chowdeckCallbackSchema))
    body: ChowdeckCallbackRequest,
  ): Promise<ChowdeckCallbackResponse> {
    return this.chowdeckService.finishSignIn(user.id, body);
  }

  @Patch('connection')
  setDefaultAddress(
    @CurrentUser() user: SessionUser,
    @Body(new ParseWithSchemaPipe(updateChowdeckConnectionSchema))
    body: UpdateChowdeckConnectionRequest,
  ): Promise<ChowdeckConnectionResponse> {
    return this.addressesService.setDefault(user.id, body.defaultAddressId);
  }

  @Delete('connection')
  @HttpCode(HttpStatus.NO_CONTENT)
  disconnect(@CurrentUser() user: SessionUser): Promise<void> {
    return this.chowdeckService.disconnect(user.id);
  }

  @Get('addresses')
  async addresses(
    @CurrentUser() user: SessionUser,
  ): Promise<SavedAddressesResponse> {
    return { addresses: await this.addressesService.list(user.id) };
  }

  @Get('addresses/search')
  async searchAddresses(
    @CurrentUser() user: SessionUser,
    @Query(new ParseWithSchemaPipe(addressSearchSchema))
    query: AddressSearchQuery,
  ): Promise<AddressSearchResponse> {
    return {
      suggestions: await this.addressesService.search(user.id, query),
    };
  }

  @Post('addresses/resolve')
  @HttpCode(HttpStatus.OK)
  async resolveAddress(
    @CurrentUser() user: SessionUser,
    @Body(new ParseWithSchemaPipe(resolveAddressSchema))
    body: ResolveAddressRequest,
  ): Promise<ResolveAddressResponse> {
    return { address: await this.addressesService.resolve(user.id, body) };
  }

  // Saved to the user's Chowdeck account after they confirmed it.
  @Post('addresses')
  async saveAddress(
    @CurrentUser() user: SessionUser,
    @Body(new ParseWithSchemaPipe(saveAddressSchema))
    body: SaveAddressRequest,
  ): Promise<SaveAddressResponse> {
    return { address: await this.addressesService.save(user.id, body) };
  }
}
