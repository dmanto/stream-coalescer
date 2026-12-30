// Print the CHANGELOG.md section for a version, used by the release workflow
import fs from 'node:fs';

const version = process.argv[2];
const changelog = fs.readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8');
const section = changelog.split(/^## /m).find(text => text.startsWith(`[${version}] - `));
if (section === undefined) {
  console.error(`No changelog entry for version ${version}`);
  process.exit(1);
}
console.log(section.slice(section.indexOf('\n')).trim());
