export interface Post {
  title: string;
  url: string;
  date: string;
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const plain = (text: string) =>
  text.replace(/^<!\[CDATA\[|\]\]>$/g, '').replace(/&(amp|lt|gt|quot|apos);/g, (_, name) => ENTITIES[name]).trim();

/** The newest posts of a Medium account, looked up once a day. Empty when Medium does not answer. */
export async function getPosts(account: string, count: number): Promise<Post[]> {
  try {
    const response = await fetch(`https://medium.com/feed/@${account}`, {
      next: { revalidate: 86_400 },
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) return [];
    const feed = await response.text();
    const items = feed.match(/<item>[\s\S]*?<\/item>/g) ?? [];
    return items
      .map(item => {
        const read = (tag: string) => plain(item.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`))?.[1] ?? '');
        return { title: read('title'), url: read('link').split('?')[0], date: read('pubDate') };
      })
      .filter(({ title, url, date }) => title && url.startsWith('https://medium.com/') && !isNaN(Date.parse(date)))
      .slice(0, count);
  } catch {
    return [];
  }
}
