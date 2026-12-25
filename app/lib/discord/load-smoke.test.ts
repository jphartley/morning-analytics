import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("loads discord.js and the local Discord trigger and listener modules without opening live network connections", async () => {
  const fetchSpy = vi.fn(() => {
    throw new Error("Discord load smoke test must not open live network connections");
  });
  vi.stubGlobal("fetch", fetchSpy);

  const discord = await import("discord.js");
  const trigger = await import("./trigger");
  const listener = await import("./listener");

  expect(discord.Client).toEqual(expect.any(Function));
  expect(discord.GatewayIntentBits).toBeDefined();
  expect(trigger.triggerImagine).toEqual(expect.any(Function));
  expect(listener.waitForImages).toEqual(expect.any(Function));
  expect(fetchSpy).not.toHaveBeenCalled();
});
