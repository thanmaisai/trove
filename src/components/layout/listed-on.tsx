import Image from 'next/image';

/**
 * Official badges of sites that list Trove. Free listings ask for the badge on the home page and check that it stays,
 * so the pictures come from their own address and the links carry no nofollow.
 */
const SITES = [
  {
    name: 'Product Hunt',
    url: 'https://www.producthunt.com/products/trove-23',
    badge: 'https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1391774&theme=neutral',
    width: 250,
    height: 54,
  },
  {
    name: 'Fazier',
    url: 'https://fazier.com',
    // The double slash belongs there
    badge: 'https://fazier.com/api/v1//public/badges/launch_badges.svg?badge_type=featured&theme=neutral',
    width: 182,
    height: 43,
  },
  {
    name: 'Nick Launches',
    url: 'https://nicklaunches.com/',
    badge: 'https://nicklaunches.com/badges/featured.png',
    width: 244,
    height: 56,
  },
  {
    name: 'Findly.tools',
    // Their check looks for this exact address
    url: 'https://findly.tools/trove?utm_source=trove&utm_medium=badge',
    badge: 'https://findly.tools/badges/findly-tools-badge-light.svg',
    width: 175,
    height: 55,
  },
  {
    name: 'Smol Launch',
    url: 'https://smollaunch.com',
    badge: 'https://smollaunch.com/badges/featured.svg',
    width: 250,
    height: 60,
  },
  {
    name: 'Launchpadly',
    url: 'https://launchpadly.co/startup/trove?ref=badge',
    badge: 'https://launchpadly.co/embed/badges/startup/trove.svg?variant=listed-on',
    width: 260,
    height: 48,
  },
  {
    name: 'ScrollLaunch',
    url: 'https://www.scrolllaunch.com/products/trove-1?ref=badge',
    badge: 'https://www.scrolllaunch.com/api/badge/trove-1',
    width: 188,
    height: 48,
  },
];

export function ListedOn() {
  return (
    <section className="listed-on">
      <h2 className="title-medium">Find Trove on</h2>
      <ul>
        {SITES.map(({ name, url, badge, width, height }) => (
          <li key={name}>
            <a href={url} target="_blank" rel="noopener">
              <Image src={badge} alt={`Trove on ${name}`} width={width} height={height} unoptimized />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
