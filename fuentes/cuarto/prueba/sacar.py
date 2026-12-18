import base64,json
from playwright.sync_api import sync_playwright
JS=r"""(()=>{const R=window.__rincon,esc=R._esc;esc.updateMatrixWorld(true);
const T=esc.children[0].constructor; let tris=[],stats={},v=[0,0,0];
const visible=o=>{for(let e=o;e;e=e.parent){if(!e.visible)return false}return true};
const dentro=(x,y,z)=>x>-8.4&&x<8.4&&y>-0.2&&y<7.9&&z>-5.8&&z<17;
esc.children.forEach(top=>{ if(top.userData.est) return; top.traverse(o=>{
  if(!o.isMesh||!visible(o)) return; const ms=[].concat(o.material); if(ms.every(m=>!m.visible)) return;
  if(ms.every(m=>m.isMeshBasicMaterial||m.isShaderMaterial||m.isSpriteMaterial)) return;
  if(ms.every(m=>m.transparent&&m.opacity<0.5)) return;
  const g=o.geometry,P=g.attributes.position,I=g.index; if(!P) return;
  const mats=[]; if(o.isInstancedMesh){for(let k=0;k<o.count;k++){const m=new o.matrixWorld.constructor();o.getMatrixAt(k,m);mats.push(m.premultiply(o.matrixWorld))}} else mats.push(o.matrixWorld);
  const n=I?I.count:P.count; let c=0;
  mats.forEach(M=>{const e=M.elements;const w=i=>{const x=P.getX(i),y=P.getY(i),z=P.getZ(i);return [e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]]};
    for(let t=0;t<n;t+=3){const a=w(I?I.getX(t):t),b=w(I?I.getX(t+1):t+1),d=w(I?I.getX(t+2):t+2);
      if(!dentro(...a)&&!dentro(...b)&&!dentro(...d)) continue; tris.push(...a,...b,...d); c++;}});
  const k=(o.name||o.parent&&o.parent.name||'?').slice(0,30); stats[k]=(stats[k]||0)+c; })});
const f=new Float32Array(tris),u=new Uint8Array(f.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));
return {b64:btoa(s),n:f.length/9,stats:Object.entries(stats).sort((a,b)=>b[1]-a[1]).slice(0,15)}})()"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    g=b.new_context(viewport={'width':800,'height':600}).new_page(); g.goto('http://localhost:8123/amor/cuarto/?fx=0#prueba'); g.wait_for_function('!!(window.__rincon&&window.__rincon._esc)',timeout=90000); g.wait_for_timeout(30000)
    r=g.evaluate(JS); print(r['n'],r['stats']); open('/tmp/bake/tris.bin','wb').write(base64.b64decode(r['b64'])); b.close()
