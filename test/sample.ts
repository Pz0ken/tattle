// Made-up findings, for the tests and the pictures in the README.
import type { Finding, Scan, Verb } from '../src/types.ts';
const f = (verb: Verb, pts: number, what: string, more = '', fix = ''): Finding => ({ verb, pts, what, more, fix });
const bridge = 'Lets its browser extension talk to a program outside the browser. It does nothing until the matching extension is installed.';

export const sample: Scan = { made: '29 Dec 2026, 21:00', umber: 2, checked: ['Ollama', 'Granola', 'Otter'], apps: [
  { name: 'Claude Desktop', by: 'Anthropic', score: 71, findings: [
    f('SEES', 20, 'Umber Finch, the hidden device check, started on this PC', 'Found in the records Claude Desktop saved on this PC.', 'Update Claude Desktop. Anthropic removed it in 20.3155.2.'),
    f('SEES', 15, 'Your microphone', 'Last used 27 Dec 2026, 09:14', 'Settings > Privacy & security > Microphone'),
    f('TOUCHES', 15, 'A bridge into Chrome', bridge, 'Remove the browser extension if you do not use it.'),
    f('TOUCHES', 5, 'Set that bridge up for 2 browsers you do not have', 'Not found on this PC: Brave, Vivaldi'),
    f('RUNS', 8, 'Running right now with no window open', '6 processes, 540 MB of memory', 'Quit it from the tray icon, not just the X button.'),
    f('RUNS', 8, 'Starts by itself with Windows', 'Startup entry "Claude"', 'Settings > Apps > Startup, or the Services app.')] },
  { name: 'ChatGPT in Chrome', by: 'Chrome extension', score: 55, findings: [
    f('SEES', 25, 'Every page you open', 'It asked for access to all websites', 'Chrome > Extensions > Details > Site access: On click.'),
    f('SEES', 10, 'Your browsing history'), f('TOUCHES', 20, 'Can click and type in your tabs', 'It holds the "debugger" permission')] },
  { name: 'Codex', by: 'OpenAI', score: 45, findings: [
    f('TOUCHES', 20, 'Works with the sandbox off', 'sandbox_mode = danger-full-access', 'Set sandbox_mode to "workspace-write" in ~/.codex/config.toml.'),
    f('TOUCHES', 15, 'A bridge into Chrome', bridge), f('KEEPS', 10, '112 chat logs on your disk', '380 MB in ~\\.codex\\sessions, readable by any program you run', 'Delete old ones, or shorten how long they are kept.')] },
  { name: 'Cursor', by: 'Anysphere', score: 32, findings: [
    f('TOUCHES', 12, '4 tools plugged in', 'github, postgres, figma, linear', 'Remove the ones you forgot about from its MCP settings.'),
    f('TALKS TO', 5, '3 open connections right now', 'api2.cursor.sh, repo42.cursor.sh, marketplace.cursorapi.com'),
    f('SEES', 15, 'Your microphone', 'Allowed, never used', 'Settings > Privacy & security > Microphone')] },
  { name: 'Fireflies', by: 'Fireflies.ai', score: 26, findings: [
    f('SEES', 15, 'Your microphone', 'Last used 28 Dec 2026, 15:02', 'Settings > Privacy & security > Microphone'),
    f('RUNS', 3, 'Running right now'), f('RUNS', 8, 'Starts by itself with Windows')] },
  { name: 'Copilot', by: 'Microsoft', score: 16, findings: [f('RUNS', 8, 'Running right now with no window open'), f('RUNS', 8, 'Starts by itself with Windows')] },
  { name: 'Gemini CLI', by: 'Google', score: 9, findings: [f('TOUCHES', 9, '3 tools plugged in', 'filesystem, github, notion')] },
  { name: 'LM Studio', by: 'Element Labs', score: 0, findings: [] }] };
