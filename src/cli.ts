import script from '../tattle.ps1';
import page from '../dist/report.html';
import { isSea } from 'node:sea';
import { parseArgs } from 'node:util';
import { open, save } from './page.ts';
import { plain } from './plain.ts';
import { scan } from './scan.ts';
import { start } from './term/app.ts';

const HELP = `TATTLE ${VERSION} tells on your AI apps. Read-only, Windows only.

  tattle                 Look, then show the result here
  tattle --report        Look, then open the report page
    -o, --out <file>     Save the report to this file
    --no-open            Save the report, do not open it
  tattle --plain         Print the result as text
  tattle --json          Print the raw findings, write nothing
  tattle --script        Print the PowerShell script it runs, so you can read it

  -v, --version   -h, --help
`;

/** Double-clicking tattle.exe opens a window that would close before you can read it. */
async function hold(): Promise<void> {
  if (!isSea() || process.argv.length > 2 || !process.stdin.isTTY) return;
  console.log('\nPress Enter to close.');
  await new Promise(done => process.stdin.once('data', done)); process.stdin.pause();
}

async function main(): Promise<void> {
  const { values: a } = parseArgs({ options: {
    report: { type: 'boolean' }, out: { type: 'string', short: 'o' }, 'no-open': { type: 'boolean' }, plain: { type: 'boolean' }, json: { type: 'boolean' },
    script: { type: 'boolean' }, version: { type: 'boolean', short: 'v' }, help: { type: 'boolean', short: 'h' } } });
  if (a.help) return void process.stdout.write(HELP);
  if (a.version) return console.log(VERSION);
  if (a.script) return void process.stdout.write(script);
  if (process.platform !== 'win32') throw new Error('TATTLE only works on Windows for now.');

  const write = (s: Parameters<typeof save>[1]) => { const f = save(page, s, a.out); if (!a['no-open']) open(f); return f; };
  if (a.json) return console.log(JSON.stringify(await scan(script), null, 2));
  if (a.report || a.out || a['no-open']) {
    const s = await scan(script, step => process.stderr.write(`  looking at ${step}\n`));
    return console.log(`Report: ${write(s)}`);
  }
  const fancy = process.stdout.isTTY && process.stdin.isTTY && !a.plain && !process.env.NO_COLOR && process.stdout.getColorDepth() >= 24;
  if (!fancy) { process.stdout.write(plain(await scan(script, step => process.stderr.write(`  looking at ${step}\n`)))); return hold(); }

  const s = await start({ run: step => scan(script, step), report: write, calm: !!process.env.TATTLE_CALM, input: process.stdin, output: process.stdout });
  if (s?.apps[0]) console.log(`TATTLE found ${s.apps.length} AI ${s.apps.length === 1 ? 'app' : 'apps and extensions'}. ${s.apps[0].name} can see the most: ${s.apps[0].score} out of 100.`);
  process.exit(0); // a scan that was stopped halfway may still hold a PowerShell process
}
main().catch(async (e: Error) => { console.error(`TATTLE could not finish. ${e.message}`); await hold(); process.exit(1); });
