// The widgets import src/config/*.js, which are gitignored local calibration.
// On a fresh clone (or CI) they don't exist yet, so copy the tracked
// .example.js versions into place. Never overwrites a config that's there.
import { copyFileSync, existsSync } from "node:fs";

for (const name of ["wpmConfig", "robotConfig"]) {
  const target = `src/config/${name}.js`;
  if (!existsSync(target)) {
    copyFileSync(`src/config/${name}.example.js`, target);
    console.log(`created ${target} from ${name}.example.js`);
  }
}
