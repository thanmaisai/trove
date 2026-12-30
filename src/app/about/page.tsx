import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { BrandMark } from '@/components/ui/brand-mark';
import { DirectoryStats } from '@/components/browse/directory-stats';
import { HydrationBoundary } from '@tanstack/react-query';
import { prefetchTools } from '@/services/prefetch';
import { Icon, type IconName } from '@/components/ui/icon';
import { MotionStage } from '@/components/ui/motion-stage';
import { Shape, ShapeIcon, type ShapeName, type Tone } from '@/components/ui/shape-icon';
import { SocialLogo, type SocialName } from '@/components/ui/social-logo';
import { ToolLogo } from '@/components/tool/tool-logo';
import { aiTools } from '@/data/tools';
import { getPosts } from '@/lib/medium';
import { JsonLd } from '@/components/ui/json-ld';
import { developerData } from '@/lib/structured-data';

export const metadata: Metadata = {
  title: 'About',
  description: 'What Trove is, how it works, and who built it.',
  alternates: { canonical: '/about' },
};

const HEADLINE = 'The AI tools worth keeping, all in one place.';

/** Logos that circle the gem, from the outside in. */
const ORBITS = [
  { radius: 43, time: '70s', names: ['ChatGPT', 'Midjourney', 'Notion AI', 'Perplexity AI', 'GitHub Copilot', 'Runway'] },
  { radius: 27, time: '50s', names: ['Anthropic Claude', 'Gemini', 'Hugging Face'] },
];

const PRINCIPLES: { icon: IconName; shape: ShapeName; tone: Tone; title: string; text: string }[] = [
  {
    icon: 'star-fill',
    shape: 'cookie',
    tone: 'strong',
    title: 'Picked by hand',
    text: 'A person approves every app, MCP server and skill before it goes live, each with a short note on what it does.',
  },
  {
    icon: 'check',
    shape: 'clover',
    tone: 'soft',
    title: 'Honest about checks',
    text: 'Prices and setup steps show the day we compared them with the official page. If we have not yet, the entry says so.',
  },
  {
    icon: 'bookmark-fill',
    shape: 'sun',
    tone: 'sky',
    title: 'Yours to keep',
    text: 'Save what you like without an account. Sign in when you want your list on every device.',
  },
];

const SOCIALS: { name: SocialName; handle: string; url: string }[] = [
  { name: 'GitHub', handle: 'thanmaisai', url: 'https://github.com/thanmaisai' },
  { name: 'LinkedIn', handle: 'in/thanmaisai', url: 'https://www.linkedin.com/in/thanmaisai/' },
  { name: 'Medium', handle: '@thanmaisai', url: 'https://medium.com/@thanmaisai' },
];

const PROJECTS = [
  { title: 'Baseline', text: 'Setup scripts for a new Mac, in minutes', url: 'https://mac-baseline.vercel.app' },
  { title: 'Verbatim', text: 'Meeting notes on an iPhone, offline', url: 'https://github.com/thanmaisai/verbatim' },
  { title: 'Avvio', text: 'Startup platform, winner of Codefury 5.0', url: 'https://github.com/thanmaisai/avvio' },
];

/** Official badges of sites that list Trove. Add one only once its page for Trove is live. */
const LISTED_ON = [
  {
    name: 'Product Hunt',
    url: 'https://www.producthunt.com/products/trove-23',
    badge: 'https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1391774&theme=neutral',
    width: 250,
    height: 54,
  },
];

const external = { target: '_blank', rel: 'noopener noreferrer' };
const style = (values: Record<`--${string}`, string | number>) => values as CSSProperties;

export default async function AboutPage() {
  const posts = await getPosts('thanmaisai', 3);

  return (
    <div className="page">
      <JsonLd data={developerData()} />
      <div className="about">
        <MotionStage className="about-hero">
          <div>
            <h1 className="about-title">
              {HEADLINE.split(' ').map((word, index) => (
                <span key={index} className="rise mr-[0.25em]" style={style({ '--i': index })}>
                  {word}{' '}
                </span>
              ))}
            </h1>
            <p className="rise body-large mt-6 max-w-[44ch] text-muted" style={style({ '--i': 9 })}>
              Trove is a hand-picked list of AI apps, MCP servers that connect them to your own tools, and skills
              that teach them a new job.
            </p>
            <div className="rise mt-8 flex flex-wrap gap-2" style={style({ '--i': 11 })}>
              <Link href="/" className="btn btn-filled state">Browse Trove</Link>
              <a href="#developer" className="btn btn-tonal state">Meet the developer</a>
            </div>
          </div>
          <Orbit />
        </MotionStage>

        <section>
          <h2 className="headline-large reveal mb-6">In the directory today</h2>
          <HydrationBoundary state={await prefetchTools({ counts: [{}] })}>
            <DirectoryStats />
          </HydrationBoundary>
        </section>

        <section>
          <h2 className="headline-large reveal mb-6">How Trove works</h2>
          <ul className="bento">
            {PRINCIPLES.map(({ icon, shape, tone, title, text }) => (
              <li key={title} className="bento-card reveal">
                <ShapeIcon icon={icon} shape={shape} tone={tone} shapeClassName="roll" />
                <h3 className="title-large mt-6">{title}</h3>
                <p className="body-large text-muted">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* The animated card sits inside, so that links to #developer scroll to its final place */}
        <section id="developer" className="scroll-mt-20">
          <div className="developer reveal">
            <div className="portrait">
              <Shape name="cookie" className="roll" />
              <Image
                src="https://avatars.githubusercontent.com/u/91474486?v=4&s=480"
                alt="Thanmai Sai"
                width={480}
                height={480}
                unoptimized
              />
            </div>
            <div>
              <h2 className="about-title !text-[clamp(2.25rem,5cqw,3.5rem)]">Hi, I’m Thanmai Sai.</h2>
              <p className="body-large mt-4 max-w-[52ch] text-muted">
                I build things that make life easier, and sometimes try out a few crazy ideas. Trove is one of them.
              </p>
              <ul className="socials mt-8">
                {SOCIALS.map(({ name, handle, url }) => (
                  <li key={name} className="grid">
                    <a href={url} {...external} className="social">
                      <SocialLogo name={name} />
                      <span className="min-w-0">
                        <span className="title-medium block">{name}</span>
                        <span className="block truncate opacity-80">{handle}</span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className={`bento bento-pair ${posts.length > 0 ? '!grid-cols-2 max-[900px]:!grid-cols-1' : '!grid-cols-1'}`}>
          <LinkList title="Also built" links={PROJECTS} />
          {posts.length > 0 && (
            <LinkList
              title="Lately on Medium"
              links={posts.map(({ title, url, date }) => ({
                title,
                url,
                text: new Date(date).toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: 'UTC' }),
              }))}
            />
          )}
        </section>

        <section className="text-center">
          <h2 className="title-large mb-4">Find Trove on</h2>
          <ul className="flex flex-wrap justify-center gap-4">
            {LISTED_ON.map(({ name, url, badge, width, height }) => (
              <li key={name}>
                <a href={url} {...external} className="block">
                  <Image src={badge} alt={name} width={width} height={height} unoptimized />
                </a>
              </li>
            ))}
          </ul>
        </section>

        <footer className="flex flex-wrap justify-center gap-2">
          <Link href="/favorites" className="btn btn-text state">Developer favorites</Link>
          <Link href="/privacy" className="btn btn-text state">Privacy policy</Link>
          <Link href="/terms" className="btn btn-text state">Terms of service</Link>
          <a href="https://github.com/thanmaisai/trove" {...external} className="btn btn-text state">Source code</a>
        </footer>
      </div>
    </div>
  );
}

/** The gem of Trove, with well-known tools circling it. */
function Orbit() {
  return (
    <div className="orbit rise" style={style({ '--i': 3 })} aria-hidden="true">
      {ORBITS.map(({ radius, time, names }, ring) => (
        <div key={radius}>
          <div className="orbit-path" style={{ inset: `${50 - radius}%` }} />
          <div className={`orbit-ring spin loop ${ring ? 'reverse' : ''}`} style={style({ '--spin': time })}>
            {names.map((name, index) => {
              const tool = aiTools.find(entry => entry.name === name);
              return (
                tool && (
                  <div
                    key={name}
                    className="orbit-item"
                    style={style({ '--angle': `${(index / names.length) * 360}deg`, '--radius': radius })}
                  >
                    {/* Turns the other way, so the logos stay upright */}
                    <div className={`spin loop ${ring ? '' : 'reverse'}`}>
                      <ToolLogo tool={tool} eager />
                    </div>
                  </div>
                )
              );
            })}
          </div>
        </div>
      ))}
      <div className="orbit-center">
        <BrandMark />
      </div>
    </div>
  );
}

function LinkList({ title, links }: { title: string; links: { title: string; text: string; url: string }[] }) {
  return (
    <div className="bento-card reveal">
      <h2 className="title-large mb-2">{title}</h2>
      <ul className="link-list">
        {links.map(({ title: name, text, url }) => (
          <li key={url}>
            <a href={url} {...external} className="list-row state">
              <span className="min-w-0 flex-1">
                <span className="title-medium block">{name}</span>
                <span className="block text-muted">{text}</span>
              </span>
              <Icon name="open_in_new" className="text-muted" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
