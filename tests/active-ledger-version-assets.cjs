'use strict';
// Only three version/cache checks whose expected identities changed in this candidate.
const cp=require('node:child_process'),path=require('node:path');
for(const name of ['release-review-asset-consistency.js','unified-offline-engine-cache.js','unified-versioned-ux-cache.js']){
  process.stdout.write(cp.execFileSync(process.execPath,[path.join(__dirname,name)],{encoding:'utf8'}));
}
