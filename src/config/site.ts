/**
 * The one place the public domain lives. Set PUBLIC_SITE_URL in the Cloudflare
 * Pages build settings (and in .env for local builds) to change it; nothing
 * else in the code names the domain. Static text files and Markdown content
 * use the tokens {{SITE_URL}} and {{SITE_HOST}}, which scripts/postbuild.mjs
 * fills in after the build.
 */
export const DEFAULT_SITE_URL = 'https://yipeewish.space';

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
export const SITE_URL = (env?.PUBLIC_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');
export const SITE_HOST = new URL(SITE_URL).host;
