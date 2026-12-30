import { Day, Fact, OfficialLink } from '@/components/tool/fact';
import { Icon } from '@/components/ui/icon';
import type { AITool } from '@/types';

/** Who is behind the entry, as far as anybody checked. */
function Maker({ author, safety }: AITool) {
  if (safety?.maker) return `Made by ${safety.maker}. The link belongs to them.`;
  if (author) return `Listed as made by ${author}. We have not confirmed that.`;
  return 'We do not know who makes this.';
}

/** What runs, where, and what it can reach. */
function Reach({ tool }: { tool: AITool }) {
  const { address, command, sign_in: account, safety } = tool;

  if (tool.kind === 'skill') {
    return (
      <>
        {safety?.has_scripts === true && (
          <Fact icon="computer">Brings scripts, which your AI app can run on your computer.</Fact>
        )}
        {safety?.has_scripts === false && <Fact icon="description">Text only. It brings no scripts.</Fact>}
        {typeof safety?.has_scripts !== 'boolean' && (
          <Fact icon="computer">It can bring scripts that your AI app runs. We have not looked at its files yet.</Fact>
        )}
        <Fact icon="lock">
          Your AI app follows its instructions. {tool.url ? <OfficialLink href={tool.url}>Read them</OfficialLink> : 'Read them'} before
          you install it.
        </Fact>
      </>
    );
  }

  return (
    <>
      {address && <Fact icon="cloud">Runs online. Nothing to install.</Fact>}
      {command && (
        <Fact icon="computer">
          Runs on your computer, and can reach what you can reach there.{command.startsWith('npx ') && ' Needs Node.js.'}
        </Fact>
      )}
      {(address || command) && (
        <Fact icon="account_circle">
          {account ? `Works with ${account}, so it can reach what is in there.` : 'No account needed.'}
        </Fact>
      )}
      <Fact icon="lock">Your AI app can act through this server. Check what it asks for before you allow it.</Fact>
    </>
  );
}

/** What to know before setting up an MCP server or a skill. It never promises that something is safe. */
export function Safety({ tool }: { tool: AITool }) {
  const { safety } = tool;
  const warnings = [
    ...(safety?.changed ? ['Its files changed since we approved it. We are looking at it again.'] : []),
    ...(safety?.warnings ?? []),
  ];

  return (
    <>
      {warnings.length > 0 && (
        <ul className="alert mb-3 grid gap-2">
          {warnings.map(warning => (
            <li key={warning} className="flex gap-3">
              <Icon name="error" className="!size-5" />
              <span className="min-w-0">{warning}</span>
            </li>
          ))}
        </ul>
      )}
      <ul className="facts">
        <Fact icon="shield_person">
          <Maker {...tool} />
        </Fact>
        <Reach tool={tool} />
        <Fact icon="info" muted>
          {safety ? (
            <>
              Checked for known warning signs on <Day date={safety.scanned_at} />. An automatic check cannot find
              everything.
            </>
          ) : (
            'We check every entry for known warning signs once a week. This one is still waiting for its first check.'
          )}
        </Fact>
      </ul>
    </>
  );
}
