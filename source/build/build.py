import pathlib, json, base64, gzip, re, hashlib
here = pathlib.Path(__file__).resolve().parent
root = here.parent / 'TraceOne-Web-Tester'
out = here.parent / 'TraceOne-Work-Tester-v1.4.8.user.js'
header='''// ==UserScript==
// @name         TraceOne Work Tester · 模型指纹测试助手
// @namespace    https://github.com/wangchao0708/TraceOne/local-work-tester
// @version      1.4.8
// @description  点击一次，在独立页检测当前型号。支持本地详细历史与 JSON、CSV 导出。
// @match        https://chatgpt.com/*
// @match        https://chat.openai.com/*
// @downloadURL  none
// @updateURL    none
// @run-at       document-idle
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @grant        GM_removeValueChangeListener
// @grant        GM_setClipboard
// @grant        GM_openInTab
// @grant        GM_xmlhttpRequest
// @connect      api.github.com
// @sandbox      DOM
// @license      MIT
// ==/UserScript==
'''
licenses='\n/*\nBundled upstream: TraceOne commit b0e0649a5032902d3656e17bc3977d5412bade2d (2026-12-13).\nComposer adapted from PaulSec/prompt-queue-extension commit 463757cf6a3104f1cc5cc333d6c0a6280035dd28.\nNot affiliated with OpenAI or upstream authors.\n'+'\n\n'.join((root/'licenses'/x).read_text(encoding='utf8') for x in ['TraceOne-LICENSE','ModelTrace-LICENSE','Prompt-Queue-Sender-LICENSE','NOTICE.md'])+'\n*/\n'
# Git blob identifiers bind the local scorer, task and both banks to this snapshot.
base_rev='b0e0649a5032902d3656e17bc3977d5412bade2d'
pinned={
    'dist/pairs48.js':'d6eecbd1e5fdb7741cc865387bd54c2872ac8a51',
    'dist/pairs48-prompt.js':'f249736773c2d82ab1541afc46cae195e6beb11d',
    'prompts/identity-pairs48-v1.txt':'dd41be39ed07d00030fbd6bd70986c46091b33a4',
    'dist/data/pairs48-v1.json':'8dc507243df7d80da15bae9c08909c8d4503e0d1',
    'dist/data/astra63-v1.json':'11a083e15270de703d3bfc735ff0dec7a8cb5781',
}
for path, oid in pinned.items():
    raw=(root/'vendor/traceone'/path.split('/',1)[1]).read_bytes()
    if hashlib.sha1(b'blob %d\0'%len(raw)+raw).hexdigest()!=oid:
        raise ValueError('TraceOne snapshot differs: '+path)
packed={}
for name in ['pairs48-v1.json','astra63-v1.json']:
 path=root/'vendor/traceone/data'/name
 packed['./data/'+name]=base64.b64encode(gzip.compress(path.read_bytes(),compresslevel=9,mtime=0)).decode()
assets='const PACKED_ASSETS = '+json.dumps(packed,separators=(',',':'))+';\n'+'''async function readAsset(path) {
  const encoded=PACKED_ASSETS[path];
  if(!encoded) throw new Error('本脚本没有内置该历史模型资产');
  if(typeof DecompressionStream!=='function')throw new Error('请更新浏览器以解压本地参考数据');
  const bytes=Uint8Array.from(atob(encoded), c=>c.charCodeAt(0));
  return JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
}
'''
core=(root/'vendor/traceone/pairs48.js').read_text(encoding='utf8')
start=core.index('function cachedAsset(');end=core.index('\nexport const loadPairs48',start)
core=core[:start]+'''function cachedAsset(path, prepare) {
  let pending;
  return () => pending ??= readAsset(path).then(prepare).catch((error) => { pending = undefined; throw error; });
}
'''+core[end:]
core=re.sub(r'^export ', '', core, flags=re.M)
# The original full-reference scoring path is unchanged; unused online lazy paths are never invoked.
core+='\nasync function scoreLocal(text){const [data,astra]=await Promise.all([loadPairs48(),loadAstra63()]);return identifyCodex(text,data,astra);}\n'
parts=[(root/'vendor/traceone'/n).read_text(encoding='utf8').replace('export const ', 'const ',1) for n in ['pairs48-prompt.js','public-samples.js']]
version = re.search(r'@version\s+(\S+)',header)[1]
prompt = json.loads(parts[0].split(' = ',1)[1].strip().rstrip(';'))
assert prompt == (root/'vendor/traceone/identity-pairs48-v1.txt').read_text(encoding='utf8').strip()
modules = [(here / fn).read_text(encoding="utf8") for fn in ('composer.js','models.js','response.js')]
ui = (here/'ui.js').read_text(encoding='utf8')
for part in ('archive','bank','quick'):
    marker = '/* INSERT '+part+' */'
    assert ui.count(marker)==1
    ui = ui.replace(marker,(here/(part+'.js')).read_text(encoding='utf8'))
body = '\n'.join([header, licenses, '(function(){', '"use strict";',
    'const VERSION = ' + json.dumps(version) + ';', 'const BASE_REV = '+json.dumps(base_rev)+', PINNED = '+json.dumps(pinned)+';', assets, *parts, core, *modules,
    '/* UI_START */', ui, '})();', ''])
out.write_text(body,encoding='utf8',newline='\n')
print(out.resolve(),out.stat().st_size)
