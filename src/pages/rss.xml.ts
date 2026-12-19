import type { APIRoute } from 'astro';
import { SITE_URL } from '../config/site';
import { renderEditorialFeed } from '../lib/editorial-feed';

export const prerender = true;
export const GET: APIRoute = () => new Response(renderEditorialFeed(SITE_URL), {
  headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
});
