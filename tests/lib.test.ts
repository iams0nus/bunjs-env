/**
 * Tests for bunjs-env library functions
 */

import { describe, it, expect } from "bun:test";
import { parseArgs, isValidEnvKey, bunEnv } from "../src/lib";

describe("parseArgs", () => {
  it("should parse environment variables and command", () => {
    const args = ["NODE_ENV=test", "DEBUG=true", "echo", "hello"];
    const result = parseArgs(args);
    
    expect(result.envVars).toEqual({
      NODE_ENV: "test",
      DEBUG: "true"
    });
    expect(result.command).toEqual(["echo", "hello"]);
  });

  it("should handle values with equals signs", () => {
    const args = ["DATABASE_URL=postgres://user:pass@host:5432/db", "bun", "start"];
    const result = parseArgs(args);
    
    expect(result.envVars).toEqual({
      DATABASE_URL: "postgres://user:pass@host:5432/db"
    });
    expect(result.command).toEqual(["bun", "start"]);
  });

  it("should handle empty values", () => {
    const args = ["EMPTY_VAR=", "bun", "test"];
    const result = parseArgs(args);
    
    expect(result.envVars).toEqual({
      EMPTY_VAR: ""
    });
    expect(result.command).toEqual(["bun", "test"]);
  });

  it("should not parse invalid environment variable names", () => {
    const args = ["123INVALID=value", "valid-arg=not-env", "bun", "start"];
    const result = parseArgs(args);
    
    expect(result.envVars).toEqual({});
    expect(result.command).toEqual(["123INVALID=value", "valid-arg=not-env", "bun", "start"]);
  });

  it("should handle no environment variables", () => {
    const args = ["bun", "run", "start"];
    const result = parseArgs(args);
    
    expect(result.envVars).toEqual({});
    expect(result.command).toEqual(["bun", "run", "start"]);
  });
});

describe("isValidEnvKey", () => {
  it("should validate correct environment variable names", () => {
    expect(isValidEnvKey("NODE_ENV")).toBe(true);
    expect(isValidEnvKey("DEBUG")).toBe(true);
    expect(isValidEnvKey("_PRIVATE")).toBe(true);
    expect(isValidEnvKey("API_KEY_123")).toBe(true);
  });

  it("should reject invalid environment variable names", () => {
    expect(isValidEnvKey("123INVALID")).toBe(false);
    expect(isValidEnvKey("KEBAB-CASE")).toBe(false);
    expect(isValidEnvKey("with.dot")).toBe(false);
    expect(isValidEnvKey("")).toBe(false);
  });
});

describe("bunEnv integration", () => {
  it("should execute simple command with environment variables", async () => {
    const args = ["TEST_VAR=hello", "bun", "-e", "console.log(process.env.TEST_VAR)"];
    
    // This is an integration test - it actually runs the command
    const exitCode = await bunEnv(args, { debug: false });
    
    expect(exitCode).toBe(0);
  });

  it("should return non-zero exit code for failing commands", async () => {
    const args = ["TEST_VAR=hello", "bun", "-e", "process.exit(1)"];
    
    const exitCode = await bunEnv(args, { debug: false });
    
    expect(exitCode).toBe(1);
  });

  it("should throw error when no command provided", async () => {
    const args = ["TEST_VAR=hello"];
    
    expect(async () => {
      await bunEnv(args);
    }).toThrow("No command provided");
  });
});