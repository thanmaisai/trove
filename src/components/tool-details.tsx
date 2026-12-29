'use client';

import { Fragment, ReactNode, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon, type IconName } from '@/components/icon';
import { SetupTabs } from '@/components/setup-tabs';
import { Sheet } from '@/components/sheet';
import { ToolLogo } from '@/components/tool-logo';
import { useDetails } from '@/context/details-context';
import { useCopy } from '@/hooks/use-copy';
import { useSaveTool } from '@/hooks/use-save-tool';
import { categoryLabel } from '@/lib/categories';
import { extractDomain } from '@/lib/favicon';
import { kindName, priceLabel } from '@/lib/kinds';
import { AI_APPS, type AiApp, mcpSetup, TOKEN } from '@/lib/setup';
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
  if (tool.kind === 'app') return `${category}, ${priceLabel(tool.pricing).toLowerCase()}`;
  return tool.author ? `${kindName(tool)} by ${tool.author}` : `${kindName(tool)}, ${category.toLowerCase()}`;
}

function DetailsContent({ tool, onClose }: { tool: AITool; onClose: () => void }) {
  const router = useRouter();
  const { saved, toggleSaved } = useSaveTool(tool);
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

  const setup = tool.kind === 'mcp' ? mcpSetup(tool, aiApp).text : tool.command;
  const copyLabel = tool.prompt ? 'Copy prompt' : 'Copy setup';

  return (
    <>
      <ToolLogo tool={tool} size="large" />
      <h3 className="headline-small mt-4">{tool.name}</h3>
      <p className="text-muted">{subtitle(tool)}</p>

      <div className="my-5 flex flex-wrap gap-2">
        {tool.kind === 'app' && tool.url ? (
          <a href={tool.url} target="_blank" rel="noopener noreferrer" className="btn btn-filled state">
            <Icon name="open_in_new" />
            Visit website
          </a>
        ) : (
          <button
            type="button"
            className="btn btn-filled state"
            onClick={() => copy(tool.prompt ?? setup ?? '', tool.prompt ? 'Prompt' : 'Setup')}
          >
            <Icon name={copied ? 'check' : 'content_copy'} />
            {copyLabel}
          </button>
        )}
        <button type="button" className="btn btn-tonal state" onClick={toggleSaved} aria-pressed={saved}>
          <Icon name={saved ? 'bookmark-fill' : 'bookmark'} />
          {saved ? 'Saved' : 'Save'}
        </button>
      </div>

      <p className="body-large">{tool.description}</p>

      {tool.kind === 'app' && <Price tool={tool} />}
      {tool.prompt && <Prompt text={tool.prompt} />}

      {tool.kind === 'mcp' && (
        <>
          <h4 className="title-small mt-6">Set up in</h4>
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
          <h4 className="title-small mt-6 mb-2">Set up</h4>
          <pre className="snippet">{tool.command}</pre>
          <p className="mt-2 text-muted">
            Run this in your terminal. It needs Node.js, and asks which AI apps to add the skill to.
          </p>
        </>
      )}
      {setup && <SetupCheck tool={tool} />}

      {!!tool.features?.length && (
        <>
          <h4 className="title-small mt-6 mb-2">{tool.kind === 'app' ? 'Features' : 'What it can do'}</h4>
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

      {tool.kind === 'mcp' && (
        <>
          <h4 className="title-small mt-6 mb-2">Good to know</h4>
          <ul className="facts">
            {tool.address ? (
              <Fact icon="cloud">Runs online by {tool.author}. Nothing to install.</Fact>
            ) : (
              <Fact icon="computer">
                Runs on your computer.{tool.command?.startsWith('npx ') && ' Needs Node.js.'}
              </Fact>
            )}
            <Fact icon="account_circle">{tool.sign_in ? `Sign in with ${tool.sign_in}.` : 'No account needed.'}</Fact>
            <Fact icon="lock">
              Your AI app can act through this server. Check what it asks for before you allow it.
            </Fact>
          </ul>
        </>
      )}

      {tool.tags.length > 0 && (
        <>
          <h4 className="title-small mt-6 mb-2">Find similar</h4>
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
    </>
  );
}

function Fact({ icon, muted = false, children }: { icon: IconName; muted?: boolean; children: ReactNode }) {
  return (
    <li>
      <Icon name={icon} />
      <span className={muted ? 'text-muted' : undefined}>{children}</span>
    </li>
  );
}

function OfficialLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="link">
      {children}
    </a>
  );
}

/** The day somebody compared the entry with the official page, and a link to that page. */
function Checked({ tool }: { tool: AITool }) {
  if (!tool.checked_at || !tool.source_url) return null;
  const day = new Date(tool.checked_at).toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: 'UTC' });
  return (
    <>
      Checked on <time dateTime={tool.checked_at}>{day}</time> on{' '}
      <OfficialLink href={tool.source_url}>{extractDomain(tool.source_url)}</OfficialLink>.
    </>
  );
}

function Price({ tool }: { tool: AITool }) {
  const label = priceLabel(tool.pricing);
  return (
    <>
      <h4 className="title-small mt-6 mb-2">Price</h4>
      <ul className="facts">
        {tool.price_note && <Fact icon="check">{tool.price_note}</Fact>}
        {tool.student_offer && <Fact icon="school">{tool.student_offer}</Fact>}
        {tool.checked_at ? (
          <Fact icon="info" muted>
            <Checked tool={tool} /> Prices can change.
          </Fact>
        ) : (
          <Fact icon="info">
            {label === 'Free plan' ? 'Listed with a free plan' : `Listed as ${label.toLowerCase()}`}. We have not checked
            this yet, so look at the website before you pay.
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
      <h4 className="title-small mt-6 mb-2">Prompt</h4>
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
