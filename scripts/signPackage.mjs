/* Copyright © 2026 Zenin Easa Panthakkalakath */

// Signs every built .kjp/.kja in out/ under the konjugate.fintech namespace prefix (reserved in
// Konjugate core's registry/ -- see that repo's docs/registry.md). The private keys never live
// in either repo; they're read here from environment variables so they can come from CI secrets
// (see .github/workflows/build.yml) or local, gitignored files for a manual release build.
//
// Usage: FINTECH_SIGNING_ECDSA_P521_KEY="$(cat ecdsa-p521.private.pem)" \
//        FINTECH_SIGNING_ML_DSA_87_KEY="$(cat ml-dsa-87.private.pem)" node scripts/signPackage.mjs
// (the two keys core's scripts/generateSigningKeys.mjs makes; a package is signed with both, post-quantum).

import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { fintechRoot, konjugateModule } from './konjugatePaths.mjs';

const { signPackageArchive } = await import(pathToFileURL(konjugateModule('src/packageArchive.mjs')));

const privateKeys = [process.env.FINTECH_SIGNING_ECDSA_P521_KEY, process.env.FINTECH_SIGNING_ML_DSA_87_KEY];
if (!privateKeys.every(Boolean)) throw new Error('FINTECH_SIGNING_ECDSA_P521_KEY and FINTECH_SIGNING_ML_DSA_87_KEY must both be set: a package is signed with both. See docs/registry.md in the Konjugate core repository for how the keys are made and registered.');

const outputDirectory = join(fintechRoot, 'out');
const targets = (await readdir(outputDirectory)).filter((name) => name.endsWith('.kjp') || name.endsWith('.kja'));
if (targets.length === 0) throw new Error(`No .kjp/.kja files found in ${outputDirectory} -- run the build first.`);

for (const name of targets) {
    const path = join(outputDirectory, name);
    const signed = signPackageArchive(await readFile(path), { privateKeys, prefix: 'konjugate.fintech' });
    await writeFile(path, signed);
    console.log(`Signed ${name}`);
}
