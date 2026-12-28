// Load the same classic scripts as index.html, without a browser.
const {readFileSync}=require('node:fs'),{join}=require('node:path');
const scripts=['kit.js','games/cards.js','games/solitaire.js','games/patience-search.js','games/patience-deals.js','games/patience-library.js'];
const document={querySelector:()=>({addEventListener(){}}),addEventListener(){}};
module.exports=Function('document',scripts.map(f=>readFileSync(join(__dirname,'..',f),'utf8')).join('\n')+
  '\nreturn {makePatience,patienceSeeded,patienceSearch,patienceComplete,patienceApply,patienceKey,patienceMoves,patienceChild,patienceHint,patienceSource,patienceTargets,patienceDraw,patienceMove,patienceCatalog,patienceDecode,patienceDifficulty,patiencePiles,patienceDeal,patienceProof};')(document);
