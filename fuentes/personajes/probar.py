import asyncio, sys
from playwright.async_api import async_playwright
Q=sys.argv[1]; W,H=int(sys.argv[2]),int(sys.argv[3])
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=await b.new_context(viewport={'width':W,'height':H},is_mobile=W<700,has_touch=W<700); pg=await c.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)))
    await pg.add_init_script("localStorage.setItem('amor-guia-modo-prueba','1');localStorage.setItem('amor-sin-efectos','1')")
    await pg.goto(f'http://localhost:8123/amor/cuarto/?r=modo-prueba&recibe=1&hora=manana&fx=0&personaje={Q}#prueba')
    for _ in range(60):
      await pg.wait_for_timeout(1000)
      if await pg.evaluate("!!(window.__rincon&&__rincon._pj&&__rincon._pj.listo)"): break
    await pg.wait_for_timeout(9000)
    est="(()=>{const s=__rincon._st,q=__rincon._pj;return [s.x.toFixed(2),s.z.toFixed(2),s.foco,s.pend,s.rapidez.toFixed(2),s.ruta&&s.ruta.length,q.giro.toFixed(2)].join(' ')})()"
    async def foto(n): print(n, await pg.evaluate(est)); await pg.screenshot(path=f'/home/claude/prueba/{Q}_{n}.png')
    await foto('0inicio')
    await pg.evaluate("__rincon.recorrido(['disco'],600)")
    for i in range(1,5): await pg.wait_for_timeout(3500); await foto(f'{i}camina')
    for _ in range(40):
      if await pg.evaluate("__rincon._st.foco"): break
      await pg.wait_for_timeout(1000)
    await pg.wait_for_timeout(5000); await foto('5foco')
    await pg.evaluate("(()=>{__rincon.detenerRecorrido();const s=__rincon._st;s.foco=null;s.yaw=2.6;s.yawS=2.6})()"); await pg.wait_for_timeout(500)
    await pg.evaluate("(()=>{const s=__rincon._st;s.yaw=2.6;s.yawS=2.6;__rincon._pj.meta=2.6+Math.PI*0.05})()"); await pg.wait_for_timeout(6000); await foto('6cara')
    print('errores',er[:4]); await b.close()
asyncio.run(main())
