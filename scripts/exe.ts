// Builds dist/tattle.exe: Node.js with dist/tattle.cjs inside. Run "npm run build" first.
// Uses the Node.js that runs this script, with its icon and name replaced.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { Data, NtExecutable, NtExecutableResource, Resource } from 'resedit';

if (process.platform !== 'win32') throw new Error('Build the .exe on Windows.');
const { version } = JSON.parse(readFileSync('package.json', 'utf8')), OUT = 'dist/tattle.exe';

writeFileSync('dist/sea.json', JSON.stringify({ main: 'dist/tattle.cjs', output: 'dist/tattle.blob', disableExperimentalSEAWarning: true }));
execFileSync(process.execPath, ['--experimental-sea-config', 'dist/sea.json'], { stdio: 'inherit' });

const exe = NtExecutable.from(readFileSync(process.execPath), { ignoreCert: true }), res = NtExecutableResource.from(exe);
const icon = Data.IconFile.from(readFileSync('assets/tattle.ico')), group = Resource.IconGroupEntry.fromEntries(res.entries)[0]!;
Resource.IconGroupEntry.replaceIconsForResource(res.entries, group.id, group.lang, icon.icons.map(i => i.data));
const info = Resource.VersionInfo.fromEntries(res.entries)[0]!, [a = 0, b = 0, c = 0] = version.split('.').map(Number);
info.setFileVersion(a, b, c, 0, 1033); info.setProductVersion(a, b, c, 0, 1033);
for (const lang of info.getAllLanguagesForStringValues()) info.setStringValues(lang, {
  ProductName: 'TATTLE', FileDescription: 'TATTLE tells on your AI apps', CompanyName: 'Pz0ken', OriginalFilename: 'tattle.exe', InternalName: 'tattle',
  LegalCopyright: 'MIT licence. Contains Node.js, copyright Node.js contributors.', ProductVersion: version, FileVersion: version });
info.outputToResourceEntries(res.entries);
// Node.js looks for the app in a resource with this name, and only when its switch says 1.
const blob = readFileSync('dist/tattle.blob');
res.entries.push({ type: 10, id: 'NODE_SEA_BLOB', lang: 0, codepage: 0, bin: blob.buffer.slice(blob.byteOffset, blob.byteOffset + blob.length) as ArrayBuffer });
res.outputResource(exe);
const out = Buffer.from(exe.generate()), fuse = 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2:', at = out.indexOf(`${fuse}0`);
if (at < 0 || out.indexOf(`${fuse}0`, at + 1) >= 0) throw new Error('This Node.js cannot be turned into a single file.');
out[at + fuse.length] = 0x31;
writeFileSync(OUT, out);
console.log(`Built ${OUT}`);
