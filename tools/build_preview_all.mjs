import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const ts = require('C:/ProgramData/cocos/editors/Creator/3.8.8/resources/app.asar.unpacked/node_modules/typescript/lib/typescript.js');

const root = 'E:/华为电脑/Cocos Creator项目/NewProject';
const preview = path.join(root, 'temp/programming/packer-driver/targets/preview');
const importMap = JSON.parse(fs.readFileSync(path.join(preview, 'import-map.json'), 'utf8'));

function fileUrl(rel) {
  return 'file:///' + encodeURI(path.resolve(root, rel).replace(/\\/g, '/'));
}

/** per-file: cc globals, module deps, exported class (for ccclass re-apply), extra exports */
const SPEC = {
  'assets/scripts/ui/ArtPaths.ts': { cc: [], deps: [], cls: null },
  'assets/scripts/data/ConfigDB.ts': {
    cc: ['JsonAsset', 'resources'],
    deps: [{ path: './GameTypes', globals: ['TABLE_FILES'] }],
    cls: null,
  },
  'assets/scripts/core/GameFlow.ts': {
    cc: ['Director', 'Node', 'director', 'js'],
    deps: [
      { path: '../data/ConfigDB', globals: ['ConfigDB'] },
      { path: './SaveManager', globals: ['SaveManager'] },
    ],
    cls: null,
  },
  'assets/scripts/core/Boot.ts': {
    cc: [
      'Color',
      'Component',
      'ImageAsset',
      'Label',
      'Node',
      'Overflow',
      'Sprite',
      'SpriteFrame',
      'UITransform',
      'assetManager',
      'js',
    ],
    deps: [
      { path: '../data/ConfigDB', globals: ['ConfigDB'] },
      { path: './GameFlow', globals: ['GameFlow'] },
      { path: './SaveManager', globals: ['SaveManager'] },
      { path: '../ui/ArtPaths', globals: ['Art'] },
      { path: '../ui/UiKit', globals: ['addHit', 'addSprite', 'addTextButton', 'loadFrame', 'onTap'] },
    ],
    cls: 'Boot',
  },
  'assets/scripts/ui/Pages.ts': {
    cc: ['Component', 'EventTouch', 'Node', 'Sprite', 'SpriteFrame', 'UITransform'],
    deps: [
      { path: './ArtPaths', globals: ['Art'] },
      { path: './UiKit', globals: ['addHit', 'addSprite', 'loadFrame'] },
      { path: '../data/ConfigDB', globals: ['ConfigDB'] },
      { path: '../core/GameFlow', globals: ['GameFlow'] },
      { path: '../core/SaveManager', globals: ['SaveManager'] },
    ],
    cls: 'HomeController',
  },
  'assets/scripts/core/SceneShell.ts': {
    cc: ['Component', 'director', 'js'],
    deps: [
      { path: '../data/ConfigDB', globals: ['ConfigDB'] },
      { path: './GameFlow', globals: ['SCENE_NAMES'] },
      { path: './SaveManager', globals: ['SaveManager'] },
      { path: '../ui/Pages', globals: ['buildMeta', 'buildResult', 'buildWorldMap', 'HomeController'] },
      { path: '../world/ExploreController', globals: ['ExploreController'] },
      { path: '../battle/CastleBattleController', globals: ['CastleBattleController'] },
    ],
    cls: 'SceneShell',
  },
  'assets/scripts/world/ExploreController.ts': {
    cc: ['Color', 'Component', 'EventTouch', 'Graphics', 'Node', 'UITransform', 'Vec3'],
    deps: [
      { path: '../ui/ArtPaths', globals: ['Art', 'CASTLE_GATES'] },
      { path: '../ui/UiKit', globals: ['addHit', 'addSprite', 'onTap'] },
      { path: '../data/ConfigDB', globals: ['ConfigDB'] },
      { path: '../data/GameTypes', globals: [] },
      { path: '../core/GameFlow', globals: ['GameFlow'] },
      { path: '../core/SaveManager', globals: ['SaveManager'] },
    ],
    cls: 'ExploreController',
  },
  'assets/scripts/battle/CastleBattleController.ts': {
    cc: ['Color', 'Component', 'Graphics', 'Node', 'UITransform', 'Vec3'],
    deps: [
      { path: '../ui/ArtPaths', globals: ['Art'] },
      { path: '../ui/UiKit', globals: ['addHit', 'addLabel', 'addSprite', 'PAPER'] },
      { path: '../data/ConfigDB', globals: ['ConfigDB'] },
      { path: '../core/GameFlow', globals: ['GameFlow'] },
      { path: '../core/SaveManager', globals: ['SaveManager'] },
    ],
    cls: 'CastleBattleController',
  },
};

function transpile(rel) {
  let src = fs.readFileSync(path.join(root, rel), 'utf8');
  // drop ccclass decorator + _decorator destructure (we re-apply manually)
  src = src.replace(/^@ccclass\([^)]*\)\s*$/gm, '');
  src = src.replace(/^\s*const\s*\{\s*ccclass\s*\}\s*=\s*_decorator;\s*$/gm, '');
  const out = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2020,
      experimentalDecorators: false,
      useDefineForClassFields: false,
      isolatedModules: true,
    },
    fileName: path.basename(rel),
  }).outputText;

  const exportNames = [];
  let body = out
    .replace(/^import[\s\S]*?;\s*$/gm, '')
    .replace(/^export\s+default\s+/gm, '')
    .replace(/^export\s+(const|let|var|function|class|async function)\s+([A-Za-z_$][\w$]*)/gm, (m, kw, name) => {
      exportNames.push(name);
      return `${kw} ${name}`;
    })
    .replace(/^export\s*\{([^}]*)\};?\s*$/gm, (m, inner) => {
      inner
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((piece) => {
          const parts = piece.split(/\s+as\s+/);
          exportNames.push((parts[1] || parts[0]).trim());
        });
      return '';
    });
  return { body, exportNames };
}

function build(rel, spec) {
  const { body, exportNames } = transpile(rel);
  const deps = spec.deps;
  const selfChunkRel = importMap.imports[fileUrl(rel)].replace('./', '');
  const selfDir = path.posix.dirname(selfChunkRel);
  const depSpecs = deps.map((d) => {
    const depRel = path.posix.normalize(path.posix.join(path.posix.dirname(rel), d.path)) + '.ts';
    const target = importMap.imports[fileUrl(depRel)];
    if (!target) {
      console.log('MISSING DEP', rel, d.path, '->', depRel);
      return '"./missing"';
    }
    const abs = target.replace('./', '');
    let relPath = path.posix.relative(selfDir, abs);
    if (!relPath.startsWith('.')) relPath = './' + relPath;
    return `"${relPath}"`;
  });
  const systemDeps = `["cc"${depSpecs.length ? ', ' + depSpecs.join(', ') : ''}]`;

  const varNames = [
    '_cclegacy',
    '__checkObsolete__',
    '__checkObsoleteInNamespace__',
    '_decorator',
    ...spec.cc,
    ...deps.flatMap((d) => d.globals),
    '_dec',
    '_class',
    '_crd',
    'ccclass',
    ...exportNames,
  ];
  const uniqVars = [...new Set(varNames)];

  const ccAssign = spec.cc.map((n) => `${n} = _cc.${n};`).join(' ');
  const depSetters = deps
    .map((d, i) => `function (_dep_${i}) { ${d.globals.map((g) => `${g} = _dep_${i}.${g};`).join(' ')} }`)
    .join(', ');

  const exportCalls = exportNames
    .map((n) =>
      n === spec.cls
        ? `_export("${n}", ${n} = (_dec = ccclass('${n}'), _dec(_class = ${n}) || _class));`
        : `_export("${n}", ${n});`,
    )
    .join('\n      ');

  return `System.register(${systemDeps}, function (_export, _context) {
  "use strict";

  var ${uniqVars.join(', ')};

  void _context;
  return {
    setters: [function (_cc) {
      _cclegacy = _cc.cclegacy;
      __checkObsolete__ = _cc.__checkObsolete__;
      __checkObsoleteInNamespace__ = _cc.__checkObsoleteInNamespace__;
      _decorator = _cc._decorator;
      ${ccAssign}
    }${depSetters ? ', ' + depSetters : ''}],
    execute: function () {
      _crd = true;
      ({ ccclass } = _decorator);
      _cclegacy._RF.push({}, "fyjz${hash(rel)}", "${spec.cls || path.basename(rel, '.ts')}", undefined);

${body}

      ${exportCalls}

      _cclegacy._RF.pop();
      _crd = false;
    }
  };
});
`;
}

function hash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

let count = 0;
for (const [rel, spec] of Object.entries(SPEC)) {
  const chunkRel = importMap.imports[fileUrl(rel)];
  if (!chunkRel) {
    console.log('NO CHUNK', rel);
    continue;
  }
  const target = path.join(preview, chunkRel);
  const code = build(rel, spec);
  fs.writeFileSync(target, code);
  count += 1;
  console.log('built', path.basename(rel), '->', chunkRel, code.length);
}
console.log('done', count);
