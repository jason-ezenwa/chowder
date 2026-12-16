import { describe, expect, it } from "vitest";
import { chowdeckClientMetadata, connectChowdeckSchema } from "./chowdeck.js";

describe("connectChowdeckSchema", () => {
  it("only lets the flow return to our own paths", () => {
    expect(connectChowdeckSchema.safeParse({ returnTo: "/chat" }).success).toBe(true);

    for (const returnTo of ["https://evil.test/chat", "//evil.test", "/chat?x=1", "/admin"]) {
      expect(connectChowdeckSchema.safeParse({ returnTo }).success).toBe(false);
    }
  });
});

describe("chowdeckClientMetadata", () => {
  it("is its own client id, with the callback and logo on the same origin", () => {
    expect(chowdeckClientMetadata("https://chowder.chukwuemelie.com/")).toMatchObject({
      client_id: "https://chowder.chukwuemelie.com/oauth/client-metadata.json",
      redirect_uris: ["https://chowder.chukwuemelie.com/connect/chowdeck/callback"],
      logo_uri: "https://chowder.chukwuemelie.com/oauth/chowder-logo.png",
      token_endpoint_auth_method: "none",
    });
  });
});
