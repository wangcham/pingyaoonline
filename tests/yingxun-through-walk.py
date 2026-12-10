"""Walk the offline game from South Street to the far bank and back."""
import json
import os
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright


game = Path(__file__).resolve().parents[1] / '平遥online.html'
hook = """
window.checkGateWalk = async () => {
  aimFromStreet([-82.66,1.70,619.38], [-73.49,2.15,615.67]);
  while (regionalCity.status.ready < regionalCity.status.total) {
    if (regionalCity.status.failed) throw Error('Failed to load a district');
    for (let i=0; i<25; i++) regionalCity.update(camera, performance.now());
    await new Promise(resolve => setTimeout(resolve,0));
  }
  renderer.setAnimationLoop(null);
  scene.updateMatrixWorld(true);
  characterPavement.invalidate();
  // Follow the street, both portals, the approach, and the actual stone bridge.
  // The point on the square catches boards placed too close to the bridge route.
  const route=[[-82.66,619.38],[-73.49,615.67],[-71.49,622.69],[-67.70,635.41],
    [-64.81,646.45],[-63.05,653.15],[-49.10,664.70],[-46.411,667.679],
    [-44.417,677.070],[-43.60,683.24]];
  const avatar=streetCharacter, walking=new Set(['KeyW']), released=new Set();
  avatar.setFirstPerson(true);
  const results=[];
  for (const offset of [0,-.8,.8]) {
    const track=route.map(([x,z],i) => {
      const prev=route[Math.max(0,i-1)], next=route[Math.min(i+1,route.length-1)];
      const dx=next[0]-prev[0], dz=next[1]-prev[1], length=Math.hypot(dx,dz);
      return new T.Vector3(x+offset*dz/length,0,z-offset*dx/length);
    });
    if (!avatar.teleport(track[0].toArray(),track[1].toArray(),true)) throw Error('Could not start walk');
    const stops=track.slice(1).concat(track.slice(0,-1).reverse());
    let metres=0,frames=0;
    const previous=avatar.root.position.clone();
    for (const stop of stops) {
      const position=avatar.root.position;
      let steps=0;
      while (Math.hypot(position.x-stop.x,position.z-stop.z)>=.095) {
        if (steps++>=320) throw Error('Blocked at '+JSON.stringify({offset,stop,position:position.toArray()}));
        avatar.facePoint(stop);
        avatar.update(.05,walking,camera,minBounds,maxBounds);
        metres+=previous.distanceTo(position);
        previous.copy(position);
        frames++;
      }
      for (let i=0;i<5;i++) avatar.update(.05,released,camera,minBounds,maxBounds);
    }
    results.push({offset,metres,frames,legs:stops.length});
  }
  return results;
};
"""


def main():
    marker = 'renderer.setAnimationLoop(render);'
    source = game.read_text(encoding='utf-8')
    assert source.count(marker) == 1
    system_chrome = Path(os.environ.get('ProgramFiles', '')) / 'Google/Chrome/Application/chrome.exe'
    engine = os.environ.get('CHROME_PATH') or (str(system_chrome) if system_chrome.is_file() else None)
    with tempfile.TemporaryDirectory() as scratch, sync_playwright() as playwright:
        page_file = Path(scratch) / 'walk.html'
        page_file.write_text(source.replace(marker, marker + hook), encoding='utf-8')
        browser = playwright.chromium.launch(headless=True, executable_path=engine,
                                             args=['--enable-unsafe-swiftshader'])
        page = browser.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(page_file.as_uri(), wait_until='domcontentloaded', timeout=180000)
        page.wait_for_function("window.checkGateWalk && !document.querySelector('#start').disabled",
                               timeout=180000)
        page.locator('#start').evaluate('button => button.click()')
        results = page.evaluate('checkGateWalk()')
        assert not errors, errors
        print(json.dumps(results))
        browser.close()


if __name__ == '__main__':
    main()
