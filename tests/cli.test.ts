/**
 * End-to-end tests for the CLI binary
 */

import { describe, it, expect } from "bun:test";
import { spawn } from "bun";
import { join } from "path";

const CLI_PATH = join(import.meta.dir, "..", "bin", "bunjs-env.js");

async function runCLI(args: string[]): Promise<{ exitCode: number; stdout: string; stderr: string }> {
  const proc = spawn({
    cmd: [CLI_PATH, ...args],
    stdout: "pipe",
    stderr: "pipe",
  });

  const [stdout, stderr] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
  ]);

  const exitCode = await proc.exited;
  
  return { exitCode, stdout, stderr };
}

describe("CLI Help", () => {
  it("should show help with --help", async () => {
    const result = await runCLI(["--help"]);
    
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("bunjs-env - Cross-platform Environment Variable Setter for Bun.js");
    expect(result.stdout).toContain("Usage:");
  });

  it("should show help with -h", async () => {
    const result = await runCLI(["-h"]);
    
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("Usage:");
  });

  it("should show help with no arguments", async () => {
    const result = await runCLI([]);
    
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("Usage:");
  });
});

describe("CLI Environment Variable Setting", () => {
  it("should set single environment variable", async () => {
    const result = await runCLI([
      "TEST_VAR=hello_world", 
      "bun", 
      "-e", 
      "console.log('VAR:', process.env.TEST_VAR)"
    ]);
    
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("VAR: hello_world");
  });

  it("should set multiple environment variables", async () => {
    const result = await runCLI([
      "VAR1=value1",
      "VAR2=value2", 
      "bun", 
      "-e", 
      "console.log(`VAR1: ${process.env.VAR1}, VAR2: ${process.env.VAR2}`)"
    ]);
    
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("VAR1: value1, VAR2: value2");
  });

  it("should handle values with special characters", async () => {
    const result = await runCLI([
      "DATABASE_URL=postgres://user:password@host:5432/db?ssl=true",
      "bun", 
      "-e", 
      "console.log('DB:', process.env.DATABASE_URL)"
    ]);
    
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("DB: postgres://user:password@host:5432/db?ssl=true");
  });
});

describe("CLI Debug Mode", () => {
  it("should show debug output with --debug", async () => {
    const result = await runCLI([
      "--debug",
      "TEST_VAR=debug_test", 
      "bun", 
      "-e", 
      "console.log('Debug test')"
    ]);
    
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("🌍 Setting: TEST_VAR=debug_test");
    expect(result.stdout).toContain("🚀 Running: bun -e console.log('Debug test')");
    expect(result.stdout).toContain("Debug test");
  });
});

describe("CLI Error Handling", () => {
  it("should return non-zero exit code for failing commands", async () => {
    const result = await runCLI([
      "TEST_VAR=fail",
      "bun", 
      "-e", 
      "process.exit(42)"
    ]);
    
    expect(result.exitCode).toBe(42);
  });

  it("should handle invalid commands gracefully", async () => {
    const result = await runCLI([
      "TEST_VAR=test",
      "nonexistent_command_12345"
    ]);
    
    expect(result.exitCode).not.toBe(0);
  });
});

describe('version flag', () => {
  it('should show version with -v flag', async () => {
    const proc = Bun.spawn(['bun', 'src/index.ts', '-v']);
    const output = await new Response(proc.stdout).text();
    const pkg = await Bun.file('./package.json').json();
    
    expect(output.trim()).toBe(`bunjs-env v${pkg.version}`);
  });
});