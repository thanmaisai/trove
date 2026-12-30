'use client';

import { useEffect, useId, useRef } from 'react';
import { AI_APPS, type AiApp, mcpSetup } from '@/lib/setup';
import type { AITool } from '@/types';

interface SetupTabsProps {
  tool: AITool;
  app: AiApp;
  onChange: (app: AiApp) => void;
}

/** How to add an MCP server, with a tab for each AI app. */
export function SetupTabs({ tool, app, onChange }: SetupTabsProps) {
  const id = useId();
  const listRef = useRef<HTMLDivElement>(null);

  // The browser moves focus between the tabs. Only browsers without focusgroup load the script for it
  useEffect(() => {
    const list = listRef.current;
    if (!list || Object.hasOwn(HTMLElement.prototype, 'focusGroup')) return;
    import('@microsoft/focusgroup-polyfill/shadowless').then(({ polyfill }) => {
      if (list.isConnected) polyfill(list);
    });
  }, []);

  return (
    <>
      <div
        ref={listRef}
        className="tabs"
        role="tablist"
        aria-label="AI app"
        // Tab always lands on the selected tab
        {...{ focusgroup: 'tablist nomemory' }}
      >
        {AI_APPS.map((name, index) => (
          <button
            key={name}
            id={`${id}-tab-${index}`}
            type="button"
            role="tab"
            className="tab state"
            aria-selected={name === app}
            {...(name === app && { focusgroupstart: '' })}
            // Arrow keys move focus. Safari does not focus a button that is clicked, so both events select
            onFocus={() => onChange(name)}
            onClick={() => onChange(name)}
          >
            {name}
          </button>
        ))}
      </div>
      {AI_APPS.map((name, index) => {
        const { text, hint } = mcpSetup(tool, name);
        return (
          <div
            key={name}
            role="tabpanel"
            aria-labelledby={`${id}-tab-${index}`}
            hidden={name !== app}
            tabIndex={name === app ? 0 : undefined}
          >
            <pre className="snippet">{text}</pre>
            <p className="mt-2 text-muted">{hint}</p>
          </div>
        );
      })}
    </>
  );
}
