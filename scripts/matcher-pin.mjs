// Pure check: every locked minimatch copy must equal package.json overrides.minimatch.
const MATCHER_PATH=/(?:^|\/)node_modules\/minimatch$/;

export function checkMatcherPin(pkg,lock){
 const pinned=pkg?.overrides?.minimatch;
 if(typeof pinned!=='string'||pinned==='')throw new Error('package.json overrides.minimatch must be set');
 const packages=lock?.packages??{};
 const matchers=Object.entries(packages).filter(([p])=>MATCHER_PATH.test(p)).map(([path,p])=>({path,version:p.version,dev:p.dev===true}));
 if(matchers.length===0)throw new Error('locked matcher must be present');
 const rootEntry=matchers.find(m=>m.path==='node_modules/minimatch');
 if(!rootEntry)throw new Error('root node_modules/minimatch must be locked');
 if(rootEntry.version!==pinned)throw new Error(`node_modules/minimatch is ${rootEntry.version}, override pins ${pinned}`);
 for(const m of matchers)if(m.version!==pinned)throw new Error(`${m.path} is ${m.version}, override pins ${pinned}`);
 return matchers;
}
