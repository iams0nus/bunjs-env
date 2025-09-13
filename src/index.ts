#!/usr/bin/env bun

/**
 * @fileoverview bunjs-env CLI: Cross-platform environment variable setter for Bun.js
 * @author Sonu Sharma
 * @version 1.0.0
 */

import { bunEnv } from './lib';

/** @type {Promise<string>} Package version from package.json */
const VERSION = await Bun.file('./package.json').json().then(pkg => pkg.version);

/**
 * CLI help text displayed when user requests help or provides invalid arguments
 * @constant {string}
 */
const HELP_TEXT = `
bunjs-env - Cross-platform Environment Variable Setter for Bun.js

Usage:
  bunjs-env <KEY=value> [...KEY=value] <command> [...args]

Options:
  -h, --help     Display help information
  -v, --version  Display version number
  --debug        Enable debug logging

Examples:
  bunjs-env NODE_ENV=production bun run start
  bunjs-env PORT=3000 API_KEY=secret bun run dev
  bunjs-env DEBUG=true bun test
  bunjs-env NODE_ENV=test DATABASE_URL=postgres://localhost bun run migrate

Features:
  • Zero dependencies
  • Native Bun.js shell execution
  • Preserves environment state
  • Reliable exit code handling
  • Cross-platform support (Windows, macOS, Linux)

Documentation: https://github.com/iams0nus/bunjs-env
`;

/**
 * Main CLI entry point that handles argument parsing and command execution
 * 
 * Processes command line arguments to:
 * - Display help/version information when requested
 * - Parse environment variables and commands
 * - Execute commands with injected environment variables
 * - Handle debug mode and error reporting
 * 
 * @async
 * @function main
 * @returns {Promise<void>} Promise that resolves when CLI execution completes
 * @throws {Error} When command execution fails or invalid arguments provided
 * 
 * @example
 * // Called automatically when script runs
 * // Processes: bunjs-env NODE_ENV=production bun run start
 * await main();
 */
async function main(): Promise<void> {
  const args = process.argv.slice(2);
  
  // Handle help requests
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.log(HELP_TEXT);
    process.exit(0);
  }
  
  // Handle version requests
  if (args.includes('-v') || args.includes('--version')) {
    console.log(`bunjs-env v${VERSION}`);
    process.exit(0);
  }
  
  // Extract debug flag and clean arguments
  const debugIndex = args.indexOf('--debug');
  const debug = debugIndex !== -1;
  const cleanArgs = debug ? args.filter(arg => arg !== '--debug') : args;
  
  try {
    const exitCode = await bunEnv(cleanArgs, { debug });
    process.exit(exitCode);
  } catch (error) {
    console.error('❌ Error:', error instanceof Error ? error.message : String(error));
    console.log('\nUse --help for usage information');
    process.exit(1);
  }
}

/**
 * Global error handler for unhandled promise rejections
 * Ensures the process exits cleanly with proper error reporting
 * 
 * @param {unknown} error - The unhandled rejection error
 */
process.on('unhandledRejection', (error) => {
  console.error('❌ Unhandled error:', error);
  process.exit(1);
});

/**
 * Signal handler for SIGINT (Ctrl+C)
 * Provides graceful shutdown with user-friendly message
 */
process.on('SIGINT', () => {
  console.log('\n👋 Goodbye!');
  process.exit(0);
});

/**
 * Entry point guard: only run main() when script is executed directly
 * Allows the file to be imported as a module without auto-execution
 */
if (import.meta.main) {
  main();
}