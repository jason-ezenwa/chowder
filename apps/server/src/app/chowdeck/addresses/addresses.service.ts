import { Injectable } from '@nestjs/common';
import type {
  AddressSearchQuery,
  AddressSuggestion,
  ChowdeckConnectionResponse,
  ResolveAddressRequest,
  ResolvedAddress,
  SavedAddress,
  SaveAddressRequest,
} from '@chowder/contracts';
import { chowdeckError } from '../chowdeck-errors';
import { CHOWDECK_TOOLS } from '../chowdeck.constants';
import { ChowdeckService } from '../chowdeck.service';
import { McpClientService } from '../mcp/mcp-client.service';
import {
  defaultAddressLabel,
  toResolvedAddress,
  toSaveAddressArgs,
  toSavedAddresses,
  toSavedAddressResult,
  toSuggestions,
} from './addresses.utils';

// The user's addresses live on their Chowdeck account. These call the MCP
// tools directly, never through the agent.
@Injectable()
export class AddressesService {
  constructor(
    private readonly mcpClientService: McpClientService,
    private readonly chowdeckService: ChowdeckService,
  ) {}

  async list(userId: string): Promise<SavedAddress[]> {
    const addresses = toSavedAddresses(
      await this.mcpClientService.callTool(
        userId,
        CHOWDECK_TOOLS.savedAddresses,
        {},
      ),
    );

    await this.chowdeckService.dropStaleDefault(
      userId,
      addresses.map(({ id }) => id),
    );

    return addresses;
  }

  // One session token per search, reused by the resolve that follows it.
  async search(
    userId: string,
    { q, sessionToken }: AddressSearchQuery,
  ): Promise<AddressSuggestion[]> {
    return toSuggestions(
      await this.mcpClientService.callTool(
        userId,
        CHOWDECK_TOOLS.searchAddresses,
        {
          query: q,
          session_token: sessionToken,
        },
      ),
    );
  }

  async resolve(
    userId: string,
    request: ResolveAddressRequest,
  ): Promise<ResolvedAddress> {
    const args =
      'placeId' in request
        ? { place_id: request.placeId }
        : { latitude: request.latitude, longitude: request.longitude };

    const address = toResolvedAddress(
      await this.mcpClientService.callTool(
        userId,
        CHOWDECK_TOOLS.resolveAddress,
        {
          ...args,
          ...(request.sessionToken && { session_token: request.sessionToken }),
        },
      ),
    );

    if (!address) throw chowdeckError('chowdeck-request-failed');

    return address;
  }

  async save(
    userId: string,
    request: SaveAddressRequest,
  ): Promise<SavedAddress> {
    const address = toSavedAddressResult(
      await this.mcpClientService.callTool(
        userId,
        CHOWDECK_TOOLS.saveAddress,
        toSaveAddressArgs(request),
      ),
    );

    if (!address) throw chowdeckError('chowdeck-request-failed');

    return address;
  }

  // The default must be one of the saved addresses, checked against Chowdeck.
  async setDefault(
    userId: string,
    addressId: number,
  ): Promise<ChowdeckConnectionResponse> {
    const address = (await this.list(userId)).find(
      (saved) => saved.id === addressId,
    );

    if (!address) throw chowdeckError('chowdeck-request-failed');

    return this.chowdeckService.saveDefaultAddress(userId, {
      id: address.id,
      label: defaultAddressLabel(address),
    });
  }
}
