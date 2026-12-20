const unitKey = /^[a-f0-9]{32}$/;
export const validAdsterraKey = key => typeof key === 'string' && unitKey.test(key);

export function adsterraFrame(units, availableWidth) {
  const wide = availableWidth >= 468 && validAdsterraKey(units?.wide);
  const key = wide ? units.wide : units?.compact;
  const width = wide ? 468 : 300;
  const height = wide ? 60 : 250;
  if (!validAdsterraKey(key) || availableWidth < width) return null;

  const frame = document.createElement('iframe');
  frame.title = 'Publicidad de Adsterra';
  frame.width = width;
  frame.height = height;
  frame.setAttribute('sandbox', 'allow-scripts allow-popups');
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.style.cssText = 'display:block;border:0;max-width:100%;margin-inline:auto';
  const options = JSON.stringify({ key, format: 'iframe', height, width, params: {} });
  frame.srcdoc = `<!doctype html><html lang="es"><meta charset="utf-8">
    <style>html,body{margin:0;overflow:hidden;background:transparent}</style>
    <script>
      window.atOptions=${options};
      function checkBanner(){
        parent.postMessage('nexus-adsterra-loader-loaded','*');
        setTimeout(()=>{
          const frame = [...document.querySelectorAll('iframe')].find(candidate => {
            const source = candidate.getAttribute('src') || '';
            return (candidate.hasAttribute('srcdoc') || source.startsWith('https://') || source.startsWith('//')) &&
              candidate.getBoundingClientRect().height >= 20;
          });
          parent.postMessage(frame ? 'nexus-adsterra-frame-mounted' : 'nexus-adsterra-no-banner-frame','*');
        },5000);
      }
    </script>
    <script data-cfasync="false" src="https://bauval.org/22/${key}" onload="checkBanner()" onerror="parent.postMessage('nexus-adsterra-loader-error','*')"></script></html>`;
  return frame;
}
