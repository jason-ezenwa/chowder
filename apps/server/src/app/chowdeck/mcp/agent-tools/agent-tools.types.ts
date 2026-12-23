import type {
  DefaultAddress,
  MealPlanDay,
  ToolDisplayMetadata,
} from '@chowder/contracts';
import type { ToolSet } from 'ai';

// Which keep-list trim a tool's result goes through.
export type AgentTrim =
  | 'restaurants'
  | 'menu'
  | 'products'
  | 'addresses'
  | 'cart'
  | 'order'
  | 'vouchers';

// How one allowlisted Chowdeck tool reaches the model.
export type AllowedChowdeckTool = {
  trim: AgentTrim;
  metadata: ToolDisplayMetadata;
  // Arguments we fix; they're taken out of the schema the model sees.
  fixedArgs?: Record<string, unknown>;
  // A line added to Chowdeck's description where we change its behaviour.
  note?: string;
  // What the model is told when Chowdeck refuses the call, if not the shared text.
  refusedMessage?: string;
};

// What the agent gets from Chowdeck for one turn.
export type ChowdeckTurn =
  | {
      status: 'connected';
      defaultAddress: DefaultAddress | null;
      tools: ToolSet;
      close: () => Promise<void>;
    }
  | { status: 'not-connected' | 'reconnect-required' | 'unavailable' };

export type AgentRestaurant = {
  id: number | null;
  name: string | null;
  location: string | null;
  tags: string[];
  isOpen: boolean | null;
  openingTimeText: string | null;
  temporarilyUnavailable: boolean | null;
  temporarilyUnavailableReason: string | null;
  hours: Partial<Record<MealPlanDay, string>>;
  rating: { average: number | null; count: number | null };
  delivery: {
    price: number | null;
    minMinutes: number | null;
    maxMinutes: number | null;
  };
  minimumOrder: number | null;
  currency: string | null;
};

export type AgentAddOnGroup = {
  groupId: number | null;
  name: string | null;
  min: number | null;
  max: number | null;
  items: {
    id: number | null;
    name: string | null;
    price: number | null;
    inStock: boolean | null;
  }[];
};

export type AgentDish = {
  id: number | null;
  name: string | null;
  description: string | null;
  // Kobo.
  price: number | null;
  discountPrice?: number;
  priceDescription: string | null;
  inStock: boolean | null;
  category: string | null;
  image?: string;
  addOns: AgentAddOnGroup[];
};

export type AgentAddress = {
  id: number | null;
  prettyName: string | null;
  tag: string | null;
  street: string | null;
  houseNumber: string | null;
  floor: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
};

export type JsonObjectSchema = {
  properties?: Record<string, unknown>;
  required?: string[];
};

export type { Raw } from '../../raw-values';
