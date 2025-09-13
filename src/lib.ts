/**
 * @fileoverview Core functionality for bunjs-env
 * A lightweight, zero-dependency library for cross-platform environment variable handling
 * @module bunjs-env
 * @author Sonu Sharma
 * @version 1.0.0
 */

import { $ } from "bun";

/**
 * Represents parsed command line arguments
 * @interface ParsedArgs
 */
export interface ParsedArgs {
  /** Environment variables as key-value pairs */
  envVars: Record<string, string>;
  /** Command and its arguments to execute */
  command: string[];
}

/**
 * Configuration options for command execution
 * @interface RunOptions
 */
export interface RunOptions {
  /** Enable debug logging of environment variables and commands */
  debug?: boolean;
  /** Working directory for command execution */
  cwd?: string;
}

/**
 * Parses command line arguments into environment variables and command components
 * @param {string[]} args - Raw command line arguments
 * @returns {ParsedArgs} Parsed environment variables and command
 * @example
 * ```typescript
 * const result = parseArgs(['NODE_ENV=production', 'bun', 'run', 'start']);
 * // Returns: { envVars: { NODE_ENV: 'production' }, command: ['bun', 'run', 'start'] }
 * ```
 */
export function parseArgs(args: string[]): ParsedArgs {
  const envVars: Record<string, string> = {};
  const command: string[] = [];
  
  let foundCommand = false;
  
  for (const arg of args) {
    if (!foundCommand && arg.includes('=')) {
      const equalIndex = arg.indexOf('=');
      const key = arg.slice(0, equalIndex);
      const value = arg.slice(equalIndex + 1);
      
      if (key && key.match(/^[A-Z_][A-Z0-9_]*$/i)) {
        envVars[key] = value;
        continue;
      }
    }
    
    foundCommand = true;
    command.push(arg);
  }
  
  return { envVars, command };
}

/**
 * Executes a command with the specified environment variables and options
 * @async
 * @param {Record<string, string>} envVars - Environment variables to inject
 * @param {string[]} command - Command and arguments to execute
 * @param {RunOptions} [options={}] - Execution options
 * @returns {Promise<number>} Promise resolving to the command's exit code
 * @throws {Error} When no command is provided or execution fails
 * @example
 * ```typescript
 * const exitCode = await runCommand(
 *   { NODE_ENV: 'production' }, 
 *   ['bun', 'run', 'build'], 
 *   { debug: true }
 * );
 * ```
 */
export async function runCommand(
  envVars: Record<string, string>, 
  command: string[], 
  options: RunOptions = {}
): Promise<number> {
  const { debug = false, cwd = process.cwd() } = options;
  
  if (command.length === 0) {
    throw new Error('No command provided');
  }
  
  if (debug) {
    const envString = Object.entries(envVars)
      .map(([key, value]) => `${key}=${value}`)
      .join(' ');
    
    if (envString) {
      console.log(`🌍 Setting: ${envString}`);
    }
    console.log(`🚀 Running: ${command.join(' ')}`);
  }
  
  try {
    const originalEnv = { ...process.env };
    
    Object.assign(process.env, envVars);
    
    const result = await $`${command}`.cwd(cwd).nothrow();
    
    process.env = originalEnv;
    
    return result.exitCode;
  } catch (error) {
    const originalEnv = { ...process.env };
    process.env = originalEnv;
    
    throw new Error(`Failed to execute command: ${error}`);
  }
}

/**
 * Validates if a string is a valid environment variable key
 * @param {string} key - The environment variable key to validate
 * @returns {boolean} True if valid, false otherwise
 * @example
 * ```typescript
 * isValidEnvKey('NODE_ENV'); // true
 * isValidEnvKey('123INVALID'); // false
 * isValidEnvKey('VALID_KEY_1'); // true
 * ```
 */
export function isValidEnvKey(key: string): boolean {
  if (!key || typeof key !== 'string') return false;
  
  // Must start with letter or underscore
  // Can contain only letters, numbers, and underscores
  const envKeyRegex = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
  return envKeyRegex.test(key);
}

/**
 * Main entry point for bunjs-env library
 * @async
 * @param {string[]} args - Command line arguments
 * @param {RunOptions} [options={}] - Execution options
 * @returns {Promise<number>} Promise resolving to the command's exit code
 * @example
 * ```typescript
 * const exitCode = await bunEnv(['NODE_ENV=production', 'bun', 'run', 'start']);
 * ```
 */
export async function bunEnv(args: string[], options: RunOptions = {}): Promise<number> {
  const { envVars, command } = parseArgs(args);
  return await runCommand(envVars, command, options);
}