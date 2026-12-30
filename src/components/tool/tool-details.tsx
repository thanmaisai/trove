'use client';

import { Fragment, ReactNode, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Day, Fact, OfficialLink } from '@/components/tool/fact';
import { FavoriteBadge } from '@/components/tool/favorite-badge';
import { Icon } from '@/components/ui/icon';
import { Safety } from '@/components/tool/safety';
import { SetupTabs } from '@/components/tool/setup-tabs';
import { Sheet } from '@/components/ui/sheet';
import { ToolLogo } from '@/components/tool/tool-logo';
import { useAuth } from '@/context/auth-context';
import { useDetails } from '@/context/details-context';
import { useSimilarTools } from '@/hooks/use-ai-tools';
import { useFavorite } from '@/hooks/use-admin-entry';
import { useCopy } from '@/hooks/use-copy';
import { useSaveTool } from '@/hooks/use-save-tool';
import { categoryLabel } from '@/lib/categories';
import { extractDomain } from '@/lib/favicon';
import { kindName, priceLabel } from '@/lib/kinds';
import { AI_APPS, type AiApp, mcpSetup, TOKEN } from '@/lib/setup';
import { UUID } from '@/services/ai-tools';
import type { AITool } from '@/types';

const AI_APP_KEY = 'trove-ai-app';

function readAiApp(): AiApp {
  try {
    const stored = localStorage.getItem(AI_APP_KEY);
    return AI_APPS.find(app => app === stored) ?? AI_APPS[0];
  } catch {
    return AI_APPS[0];
  }
}

function Heading({ className = '', children }: { className?: string; children: ReactNode }) {
  return <h4 className={`title-small mt-6 ${className}`}>{children}</h4>;
}

/** Details of the open entry, if there is one. */
export function ToolDetails() {
  const { tool, closeDetails } = useDetails();
  if (!tool) return null;
  return (
    <Sheet title="Details" onClose={closeDetails}>
      <DetailsContent key={tool.id} tool={tool} onClose={closeDetails} />
    </Sheet>
  );
}

function subtitle(tool: AITool): string {
  const category = categoryLabel(tool.category);
  if (tool.kind === 'app') return [category, priceLabel(tool.pricing).toLowerCase()].filter(Boolean).join(', ');
  return tool.author ? `${kindName(tool)} by ${tool.author}` : `${kindName(tool)}, ${category.toLowerCase()}`;
}

function DetailsContent({ tool, onClose }: { tool: AITool; onClose: () => void }) {
  const { openReport } = useDetails();
  const router = useRouter();
  const { isAdmin } = useAuth();
  const { saved, toggleSaved } = useSaveTool(tool);
  const { isFavorite, toggleFavorite } = useFavorite(tool);
  const { copied, copy } = useCopy();
  // The app somebody sets up once is the one they use, so the next server starts with it
  const [aiApp, setAiApp] = useState(readAiApp);

  const chooseAiApp = (app: AiApp) => {
    setAiApp(app);
    try {
      localStorage.setItem(AI_APP_KEY, app);
    } catch {
      // Only this visit remembers it
    }
  };

  // An entry that only has the basics so far sends people to its website
  const hasSetup = !!(tool.address || tool.command);
  const setup = tool.kind === 'mcp' && hasSetup ? mcpSetup(tool, aiApp).text : tool.command;
  const toCopy = tool.prompt ?? setup;
  const copyLabel = tool.prompt ? 'Copy prompt' : 'Copy setup';

  // A prompt is only text to copy, so there is nothing to warn about
  const hasSafety = tool.kind === 'mcp' || (tool.kind === 'skill' && !tool.prompt);

  return (
    <>
      <FavoriteBadge show={isFavorite}>
        <ToolLogo tool={tool} size="large" />
      </FavoriteBadge>
      <h3 className="headline-small mt-4">{tool.name}</h3>
      <p className="text-muted">{subtitle(tool)}</p>
      {isFavorite && (
        <Link href="/favorites" className="chip state mt-3" onClick={onClose}>
          <Icon name="star-fill" className="text-primary" />
          Developer favorite
        </Link>
      )}

      <div className="my-5 flex flex-wrap gap-2">
        {!toCopy && tool.url ? (
          <a href={tool.url} target="_blank" rel="noopener noreferrer" className="btn btn-filled state">
            <Icon name="open_in_new" />
            Visit website
          </a>
        ) : (
          <button
            type="button"
            className="btn btn-filled state"
            onClick={() => copy(toCopy ?? '', tool.prompt ? 'Prompt' : 'Setup')}
          >
            <Icon name={copied ? 'check' : 'content_copy'} />
            {copyLabel}
          </button>
        )}
        <button type="button" className="btn btn-tonal state" onClick={toggleSaved} aria-pressed={saved}>
          <Icon name={saved ? 'bookmark-fill' : 'bookmark'} />
          {saved ? 'Saved' : 'Save'}
        </button>
        {/* A website is always a favorite, and the bundled list cannot change */}
        {isAdmin && tool.kind !== 'site' && UUID.test(tool.id) && (
          <button type="button" className="btn btn-outlined state" onClick={toggleFavorite} aria-pressed={isFavorite}>
            <Icon name={isFavorite ? 'star-fill' : 'star'} />
            Favorite
          </button>
        )}
      </div>

      {/* One bad day of a website says nothing, so it takes two checks in a row */}
      {tool.safety && tool.safety.failures > 1 && (
        <p className="alert mb-5">The link did not work in our last checks. We are looking at it.</p>
      )}
      <p className="body-large">{tool.description}</p>

      {tool.kind === 'app' && <Price tool={tool} />}
      {tool.prompt && <Prompt text={tool.prompt} />}

      {tool.kind === 'mcp' && hasSetup && (
        <>
          <Heading>Set up in</Heading>
          <SetupTabs tool={tool} app={aiApp} onChange={chooseAiApp} />
          {tool.token_url && setup?.includes(TOKEN) && (
            <p className="mt-2 text-muted">
              {aiApp} needs a token for this server. Create one on{' '}
              <OfficialLink href={tool.token_url}>{extractDomain(tool.token_url)}</OfficialLink>, put it where it says{' '}
              {TOKEN}, and keep it to yourself.
            </p>
          )}
          {tool.command?.includes('/path/to/') && (
            <p className="mt-2 text-muted">Put the path of your own folder where it says /path/to/your/folder.</p>
          )}
        </>
      )}
      {tool.kind === 'skill' && tool.command && (
        <>
          <Heading className="mb-2">Set up</Heading>
          <pre className="snippet">{tool.command}</pre>
          <p className="mt-2 text-muted">
            Run this in your terminal. It needs Node.js
            {/^npx skills\b/.test(tool.command) ? ', and asks which AI apps to add the skill to.' : '.'}
          </p>
        </>
      )}
      {setup && <SetupCheck tool={tool} />}
      {!hasSetup && !tool.prompt && (tool.kind === 'mcp' || tool.kind === 'skill') && (
        <p className="mt-5 text-muted">We have not added the setup steps yet. The website explains how to set it up.</p>
      )}

      {!!tool.features?.length && (
        <>
          <Heading className="mb-2">{tool.kind === 'app' ? 'Features' : 'What it can do'}</Heading>
          <ul>
            {tool.features.map(feature => (
              <li key={feature} className="flex gap-3 py-1.5">
                <Icon name="check" className="size-5 text-primary" />
                {feature}
              </li>
            ))}
          </ul>
        </>
      )}

      {hasSafety && (
        <>
          <Heading className="mb-2">Safety</Heading>
          <Safety tool={tool} />
        </>
      )}

      <Alternatives tool={tool} />
      {tool.tags.length > 0 && (
        <>
          <Heading className="mb-2">Find similar</Heading>
          <div className="chips">
            {tool.tags.map(tag => (
              <button
                key={tag}
                type="button"
                className="chip state"
                onClick={() => {
                  onClose();
                  router.push(`/?q=${encodeURIComponent(tag)}`);
                }}
              >
                {tag}
              </button>
            ))}
          </div>
        </>
      )}

      {/* The bundled list is not in the database, so nobody can report it */}
      {UUID.test(tool.id) && (
        <button type="button" className="btn btn-text state mt-6 -ml-3" onClick={() => openReport(tool)}>
          <Icon name="flag" />
          Report a problem
        </button>
      )}
    </>
  );
}

/** Other entries that do a similar job. A click shows their details here. */
function Alternatives({ tool }: { tool: AITool }) {
  const { openDetails } = useDetails();
  const { data } = useSimilarTools(tool);
  if (!data?.length) return null;

  return (
    <>
      <Heading className="mb-2">Alternatives</Heading>
      <div className="chips">
        {data.map(other => (
          <button key={other.id} type="button" className="chip state" onClick={() => openDetails(other)}>
            {other.name}
          </button>
        ))}
      </div>
    </>
  );
}

/** The day somebody compared the entry with the official page, and a link to that page. */
function Checked({ tool }: { tool: AITool }) {
  if (!tool.checked_at || !tool.source_url) return null;
  return (
    <>
      Checked on <Day date={tool.checked_at} /> on{' '}
      <OfficialLink href={tool.source_url}>{extractDomain(tool.source_url)}</OfficialLink>.
    </>
  );
}

function Price({ tool }: { tool: AITool }) {
  const label = priceLabel(tool.pricing);
  return (
    <>
      <Heading className="mb-2">Price</Heading>
      <ul className="facts">
        {tool.price_note && <Fact icon="check">{tool.price_note}</Fact>}
        {tool.student_offer && <Fact icon="school">{tool.student_offer}</Fact>}
        {tool.checked_at ? (
          <Fact icon="info" muted>
            <Checked tool={tool} /> Prices can change.
          </Fact>
        ) : (
          <Fact icon="info">
            {!label
              ? 'We have not added the price yet. The website has it.'
              : `${label === 'Free plan' ? 'Listed with a free plan' : `Listed as ${label.toLowerCase()}`}. We have not checked this yet, so look at the website before you pay.`}
          </Fact>
        )}
      </ul>
    </>
  );
}

function SetupCheck({ tool }: { tool: AITool }) {
  return (
    <ul className="facts mt-3">
      <Fact icon="info" muted={!!tool.checked_at}>
        {tool.checked_at ? (
          <Checked tool={tool} />
        ) : (
          <>
            We have not checked this setup yet. Compare it with the{' '}
            {tool.url ? <OfficialLink href={tool.url}>official page</OfficialLink> : 'official page'} before you run it.
          </>
        )}
      </Fact>
    </ul>
  );
}

/** Prompt text with the parts to fill in marked. They are written in square brackets. */
function Prompt({ text }: { text: string }) {
  return (
    <>
      <Heading className="mb-2">Prompt</Heading>
      <p className="snippet snippet-prompt">
        {text.split(/(\[[^\]]+\])/).map((part, index) =>
          part.startsWith('[') ? <mark key={index}>{part}</mark> : <Fragment key={index}>{part}</Fragment>
        )}
      </p>
      <p className="mt-2 text-muted">
        Replace the highlighted parts with your own. Works in ChatGPT, Claude, Gemini and other AI apps.
      </p>
    </>
  );
}
