import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProfileGateModule } from '../profile/profile-gate.module';
import { AddressesService } from './addresses/addresses.service';
import {
  ChowdeckConnection,
  ChowdeckConnectionSchema,
} from './chowdeck-connection.schema';
import {
  ChowdeckOAuthState,
  ChowdeckOAuthStateSchema,
} from './chowdeck-oauth-state.schema';
import { ChowdeckController } from './chowdeck.controller';
import { ChowdeckService } from './chowdeck.service';
import { McpClientService } from './mcp/mcp-client.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ChowdeckConnection.name, schema: ChowdeckConnectionSchema },
      { name: ChowdeckOAuthState.name, schema: ChowdeckOAuthStateSchema },
    ]),
    ProfileGateModule,
  ],
  controllers: [ChowdeckController],
  providers: [ChowdeckService, McpClientService, AddressesService],
  exports: [ChowdeckService, McpClientService],
})
export class ChowdeckModule {}
