import type { APIRoute } from 'astro';
import { drawImage, imageNames } from '../../../lib/images';
import { withKit, type Story } from '../../../lib/stories';

export async function getStaticPaths() {
  return (await withKit()).flatMap((story) => imageNames(story).map((name) => ({ params: { slug: story.id, name }, props: { story, name } })));
}
export const GET: APIRoute<{ story: Story; name: string }> = async ({ props }) =>
  new Response(new Uint8Array(await drawImage(props.story, props.name)), { headers: { 'Content-Type': 'image/png' } });
