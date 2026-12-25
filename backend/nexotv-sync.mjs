import { SaxesParser } from 'saxes';
import { transaction } from './db.mjs';

const channelId = 'UCU4TRz5_x-tiqEHRpwAVrVQ';
const feedUrl = 'https://www.youtube.com/feeds/videos.xml?channel_id=' + channelId;
const fields = new Set(['yt:videoId', 'yt:channelId', 'title', 'published']);

export function parseYouTubeFeed(xml) {
  const parser = new SaxesParser();
  const path = [];
  const videos = [];
  let entry;
  parser.on('doctype', () => { throw new Error('Unexpected feed doctype'); });
  parser.on('opentag', ({ name }) => {
    path.push(name);
    if (path.join('/') === 'feed/entry') entry = {};
  });
  const collect = value => {
    const field = path.at(-1);
    if (entry && path.length === 3 && fields.has(field)) {
      entry[field] = (entry[field] ?? '') + value;
    }
  };
  parser.on('text', collect);
  parser.on('cdata', collect);
  parser.on('closetag', () => {
    if (path.join('/') === 'feed/entry') {
      const id = entry['yt:videoId']?.trim();
      const title = Array.from(entry.title?.trim() ?? '').slice(0, 150).join('');
      const published = entry.published?.trim();
      if (entry['yt:channelId']?.trim() === channelId && /^[\w-]{11}$/.test(id ?? '') &&
          title && Number.isFinite(Date.parse(published))) {
        videos.push({ id, title, published });
      }
      entry = undefined;
    }
    path.pop();
  });
  parser.write(xml).close();
  return videos;
}

export async function syncNexoTv(pool, request = fetch) {
  const response = await request(feedUrl, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('YouTube feed unavailable');
  const videos = parseYouTubeFeed(await response.text());
  if (!videos.length) throw new Error('YouTube feed has no valid entries');
  return transaction(pool, async db => {
    let inserted = 0;
    for (const video of videos) {
      // Keep editorial settings for existing videos, including unpublished ones.
      const result = await db.query(
        `INSERT INTO nexotv_videos(slug,title,platform,video_id,published,created_at)
         VALUES ($1,$2,'youtube',$3,true,$4) ON CONFLICT DO NOTHING`,
        ['youtube-' + Buffer.from(video.id).toString('hex'), video.title, video.id, video.published],
      );
      inserted += result.rowCount;
    }
    return { checked: videos.length, inserted };
  });
}
