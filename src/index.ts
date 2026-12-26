/**
 * Public entry point for Usr Animation Engine.
 *
 * Keep this package independent from any AI provider, user interface,
 * rendering framework, and hosting platform.
 */
export const ENGINE_NAME = "Usr Animation Engine";
export const ENGINE_VERSION = "0.1.0";

export * from "./domain/index.js";
export * from "./timeline/index.js";
export * from "./math/index.js";
export * from "./scene/index.js";
export * from "./camera/index.js";
export * from "./renderer/index.js";
