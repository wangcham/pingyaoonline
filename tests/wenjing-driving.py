"""Drive the normal offline scene at the two mapped Wenjing Avenue turn links.
Run: python tests/wenjing-driving.py path/to/standalone.html [--full-roadside]
"""
import argparse
import json
import os
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright


HOOK = """
window.testWenjing = async () => {
  renderer.setAnimationLoop(null);
  const len=Math.hypot(102,373.7),sn=102/len,cs=373.7/len;
  const at=(u,v)=>[-3832.3+u*cs+v*sn,3836-u*sn+v*cs];
  const uv=(x,z)=>[(x+3832.3)*cs-(z-3836)*sn,(x+3832.3)*sn+(z-3836)*cs];
  const round=v=>Math.round(v*1000)/1000;
  const [cx,cz]=at(0,193);camera.position.set(cx,2,cz);
  const {status}=regionalCity;
  while(status.ready<status.total){
    if(status.failed)throw Error('A district failed during preload');
    regionalCity.update(camera,performance.now());
  }
  regionalCity.update(camera,performance.now());
  scene.updateMatrixWorld(true);characterPavement.invalidate();
  const runs=[];
  for(const [name,u,v,du,dv,metres] of [
    ['north-link-east',-10.8,-14.8,1,0,17],['south-link-west',8.8,455.2,-1,0,17],
    ['west-carriageway-south',-13,21,0,1,64],['east-carriageway-north',10,345,0,-1,64]
  ]){
    if(cars.spec)cars.park();const [x,z]=at(u,v),[tx,tz]=at(u+du,v+dv);
    const yaw=Math.atan2(x-tx,z-tz);
    if(!cars.spawn(vehicleCatalog[0],new T.Vector3(x,.12,z),yaw,false)||!cars.enter())throw Error('Vehicle spawn failed '+name);
    const origin=uv(cars.position.x,cars.position.z),trace=[[...origin,cars.position.y]];
    let distance=0,jump=0,impact=false;
    for(let i=0;i<660&&distance<metres;i++){
      impact=Boolean(cars.update(1/30,new Set(cars.speed<8?['KeyW']:[]),false))||impact;
      const [pu,pv]=uv(cars.position.x,cars.position.z);
      distance=(pu-origin[0])*du+(pv-origin[1])*dv;
      jump=Math.max(jump,Math.abs(cars.position.y-trace.at(-1)[2]));
      trace.push([pu,pv,cars.position.y]);
      if(i>90&&Math.abs(cars.speed)<.0001&&distance<.01)break;
    }
    const end=trace.at(-1);
    runs.push({name,distance:round(distance),start:origin.map(round),end:end.map(round),
      uRange:[Math.min(...trace.map(p=>p[0])),Math.max(...trace.map(p=>p[0]))].map(round),
      ticks:trace.length-1,jump:round(jump),minY:round(Math.min(...trace.map(p=>p[2]))),
      maxY:round(Math.max(...trace.map(p=>p[2]))),health:cars.health,impact});
  }
  cars.park();
  // Use the same pavement and solid/fixture queries as the player and car.
  // Make no inference about under-road surfacing from these height readings.
  const profiles=[];
  for(const v of [-38,75,122,174,348,420])for(const u of [-25,-17,-12,0,10,16,22,30]){
    const [x,z]=at(u,v),h=characterPavement(x,z,.14);
    profiles.push({u,v,y:round(h),blocked:Boolean(characterBlocked(x,h+.8,z)||characterPavement.blocked(x,z,h,0))});
  }
  const lamps=[],genericTrees=[],instances={};
  const limits=(u,v)=>u>=-39&&u<=42&&v>=-102&&v<=505;
  const m=new T.Matrix4(),p=new T.Vector3();
  function trail(o){
    const names=[];for(let n=o;n&&names.length<4;n=n.parent){if(n.name)names.push(n.name);}
    return names.join(' / ');
  }
  for(const g of regionalCity.groups){
    for(const tree of g.detail?.root?.userData.planting??[]){
      const [u,v]=uv(tree.x,tree.z);if(limits(u,v))genericTrees.push({u:round(u),v:round(v),x:round(tree.x),z:round(tree.z)});
    }
  }
  scene.traverse(o=>{
    if(!o.isInstancedMesh||o.isSkinnedMesh)return;
    const lamp=o.material.emissive?.getHex()===0xf7dba1;
    const key=trail(o)+' | '+o.geometry.type+' | '+o.material.color?.getHexString();
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,m);p.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);
      const [u,v]=uv(p.x,p.z);if(!limits(u,v))continue;
      instances[key]=(instances[key]??0)+1;
      if(lamp)lamps.push({name:trail(o),u:round(u),v:round(v),x:round(p.x),z:round(p.z),y:round(p.y)});
    }
  });
  return {runs,profiles,lamps,genericTrees,instances};
};
"""


def run(source, output):
    marker = 'renderer.setAnimationLoop(render);'
    html = source.read_text(encoding='utf8')
    assert html.count(marker) == 1
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
        testfile = Path(tmp) / 'drive.html'
        testfile.write_text(html.replace(marker, marker + HOOK), encoding='utf8')
        chrome = os.environ.get('CHROME_PATH', r'C:\Program Files\Google\Chrome\Application\chrome.exe')
        browser = pw.chromium.launch(executable_path=chrome, headless=True, args=['--enable-unsafe-swiftshader'])
        try:
            page = browser.new_page(viewport={'width': 640, 'height': 360})
            page.goto(testfile.as_uri(), wait_until='domcontentloaded', timeout=240000)
            page.wait_for_function("window.testWenjing && !document.querySelector('#start').disabled", timeout=240000)
            page.locator('#start').evaluate('button=>button.click()')
            result = page.evaluate('window.testWenjing()')
        finally:
            browser.close()
    if output:
        output.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf8')
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('standalone', type=Path)
    parser.add_argument('--output', type=Path)
    parser.add_argument('--full-roadside', action='store_true')
    args = parser.parse_args()
    checks = run(args.standalone.resolve(), args.output)
    for row in checks['runs']:
        print(row)
        assert row['distance'] >= (16.9 if 'link' in row['name'] else 63.9)
        assert row['health'] == 100 and not row['impact'] and row['jump'] < .08
        if 'link' in row['name']:
            assert row['uRange'][0] < -3.5 and row['uRange'][1] > 3.5
    if args.full_roadside:
        for p in checks['profiles']:
            if p['u'] in (-17,-12,10,16):
                assert .10 <= p['y'] <= .15 and not p['blocked'], p
            if p['u'] in (-25,30):
                assert .10 <= p['y'] <= .13 and not p['blocked'], p
        assert not checks['genericTrees'], 'Legacy regional tree positions inside resurveyed roadside'
        assert not checks['lamps'], 'Unverified regional street lamps inside the new side strips'
    print('Regional lamp heads:', len(checks['lamps']), 'legacy trees:', len(checks['genericTrees']))
