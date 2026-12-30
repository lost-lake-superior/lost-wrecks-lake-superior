import { drawSiteImage } from '../../lib/images';
export const GET = async () => new Response(new Uint8Array(await drawSiteImage()), { headers: { 'Content-Type': 'image/png' } });
