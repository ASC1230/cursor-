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

function transpileClean(rel) {
  let src = fs.readFileSync(path.join(root, rel), 'utf8');
  // strip ccclass decorators (we re-apply manually) to avoid tslib helpers
  src = src.replace(/^@ccclass\([^)]*\)\s*$/gm, '');
  src = src.replace(/^const\s*\{\s*ccclass\s*\}\s*=\s*_decorator;\s*$/gm, '');
  const out = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2018,
      experimentalDecorators: false,
      useDefineForClassFields: false,
    },
    fileName: path.basename(rel),
  }).outputText;
  return out
    .replace(/^import[\s\S]*?;\s*$/gm, '')
    .replace(/^export\s+class\s+/gm, 'class ')
    .replace(/^export\s*\{[^}]*\};?\s*$/gm, '')
    .replace(/^export\s+default\s+/gm, '');
}

const header = (ccNames, modNames, clsName) => `System.register(["__unresolved_0", "cc", ${modNames
  .map((_, i) => `"__unresolved_${i + 1}"`)
  .join(', ')}], function (_export, _context) {
  "use strict";

  var _reporterNs, _cclegacy, __checkObsolete__, __checkObsoleteInNamespace__, _decorator, ${ccNames.join(
    ', ',
  )}, ${modNames.map((m) => m.globals.join(', ')).join(', ')}, _dec, _class, _crd, ccclass, ${clsName};

  ${modNames
    .map(
      (m, i) => `function _reportPossibleCrUseOf${m.name}(extras) { _reporterNs.report("${m.name}", "${m.path}", _context.meta, extras); }`,
    )
    .join('\n  ')}

  return {
    setters: [function (_unresolved_) {
      _reporterNs = _unresolved_;
    }, function (_cc) {
      _cclegacy = _cc.cclegacy;
      __checkObsolete__ = _cc.__checkObsolete__;
      __checkObsoleteInNamespace__ = _cc.__checkObsoleteInNamespace__;
      _decorator = _cc._decorator;
      ${ccNames.map((n) => `${n} = _cc.${n};`).join('\n      ')}
    }, ${modNames
      .map(
        (m, i) => `function (_unresolved_${i + 1}) {
      ${m.globals.map((g) => `${g} = _unresolved_${i + 1}.${g};`).join('\n      ')}
    }`,
      )
      .join(', ')}],
    execute: function () {
      _crd = true;
      __checkObsolete__(${JSON.stringify(['_decorator', ...ccNames])});
      ({ ccclass } = _decorator);

${clsName === 'CastleBattleController' ? '' : ''}__BODY__

      _export("${clsName}", ${clsName} = (_dec = ccclass('${clsName}'), _dec(_class = ${clsName}) || _class));

      _cclegacy._RF.pop();
      _crd = false;
    }
  };
});
`;

// ---- CastleBattleController ----
{
  const rel = 'assets/scripts/battle/CastleBattleController.ts';
  const body = transpileClean(rel);
  let chunk = header(
    ['Color', 'Component', 'Graphics', 'Node', 'UITransform', 'Vec3', 'tween'],
    [
      { name: 'Art', path: '../ui/ArtPaths', globals: ['Art'] },
      {
        name: 'UiKit',
        path: '../ui/UiKit',
        globals: ['addLabel', 'addPanel', 'addSprite', 'GOLD', 'onTap', 'ORANGE', 'PAPER'],
      },
      { name: 'ConfigDB', path: '../data/ConfigDB', globals: ['ConfigDB'] },
      { name: 'GameFlow', path: '../core/GameFlow', globals: ['GameFlow'] },
      { name: 'SaveManager', path: '../core/SaveManager', globals: ['SaveManager'] },
    ],
    'CastleBattleController',
  ).replace('__BODY__', body);
  // add RF push for class id stability
  chunk = chunk.replace(
    '({ ccclass } = _decorator);',
    `({ ccclass } = _decorator);\n      _cclegacy._RF.push({}, "bb7c35Wjy1BZdJK5RYH+Ck8", "CastleBattleController", undefined);`,
  );
  const target = path.join(preview, importMap.imports[fileUrl(rel)]);
  fs.writeFileSync(target, chunk);
  console.log('wrote castle', target, chunk.length);
}
