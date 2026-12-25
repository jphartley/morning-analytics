import assert from "node:assert/strict";
import test from "node:test";
import { resolveNodeToolchain, supportsNodeVersion } from "./node-runtime.mjs";

function probe({ pathVersion, fallbackVersion = null, queueVersion = "v26.15.0" }) {
  const commands = [];
  const runtime = resolveNodeToolchain({
    requiredVersion: "26.15.0",
    versionSelector: "26",
    queueVersion,
    executable: "/runtime/launcher/node",
    commandVersion(command, args) {
      commands.push([command, ...args]);
      return command === "node" ? pathVersion : fallbackVersion;
    }
  });
  return { runtime, commands };
}

test("readiness enforces the security floor within the supported major line", () => {
  for (const version of ["v26.14.9", "v26.9.99", "v22.99.99", "v24.0.0", "v26.15.0-rc.1", null]) {
    assert.equal(supportsNodeVersion(version, "26.15.0"), false, String(version));
  }
  for (const version of ["v26.15.0", "26.15.1", "v26.16.0"]) {
    assert.equal(supportsNodeVersion(version, "26.15.0"), true, version);
  }
});

test("a patched launcher does not make a below-floor PATH runtime ready", () => {
  const { runtime } = probe({ pathVersion: "v26.14.9" });
  assert.equal(runtime.status, "failed");
  assert.equal(runtime.version, "v26.14.9");
  assert.equal(runtime.commandPrefix, null);
  assert.match(runtime.instruction, /26\.15\.0/);
});

test("a patched PATH runtime selects the actual child runtime despite an older launcher", () => {
  const { runtime, commands } = probe({ pathVersion: "v26.16.0", queueVersion: "v22.23.4" });
  assert.equal(runtime.status, "passed");
  assert.equal(runtime.version, "v26.16.0");
  assert.equal(runtime.queueNodeVersion, "v22.23.4");
  assert.deepEqual(runtime.commandPrefix, []);
  assert.deepEqual(commands, [["node", "-v"]]);
});

test("fallback selects the supported release line and verifies its security minimum", () => {
  const { runtime, commands } = probe({ pathVersion: "v24.0.0", fallbackVersion: "v26.15.0" });
  assert.equal(runtime.status, "passed");
  assert.equal(runtime.version, "v26.15.0");
  assert.deepEqual(runtime.commandPrefix, ["fnm", "exec", "--using", "26"]);
  assert.deepEqual(commands[1], ["fnm", "exec", "--using", "26", "node", "-v"]);
});

test("an unsupported fallback cannot grant readiness", () => {
  for (const fallbackVersion of ["v26.14.9", "v24.15.0", "unknown", null]) {
    const { runtime } = probe({ pathVersion: null, fallbackVersion });
    assert.equal(runtime.status, "failed");
  }
});

test("a broad or malformed runtime pin fails before probing commands", () => {
  assert.throws(() => resolveNodeToolchain({
    requiredVersion: "26",
    commandVersion() { assert.fail("must not probe an invalid requirement"); }
  }), /explicit stable/);
});
