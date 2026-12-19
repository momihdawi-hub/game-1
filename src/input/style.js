export const ICONS = {
  boost: '<path d="M7 20 20 8l13 12M7 33 20 21l13 12" fill="none" stroke="currentColor" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>',
  // a toy parachute
  brake: '<path d="M4 19a16 14 0 0 1 32 0q-4-3.5-8 0-4-3.5-8 0-4-3.5-8 0-4-3.5-8 0Z" fill="currentColor"/>'
    + '<path d="M5 20l12 12M35 20 23 32M20 19v10" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'
    + '<rect x="15" y="29" width="10" height="8" rx="2.5" fill="currentColor"/>',
}

const CSS = `
.in-host{touch-action:none;overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
.in-root{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:1}
.in-root[hidden]{display:none}
.in-stick{position:absolute;left:0;top:0;width:0;height:0;opacity:0;transition:opacity .16s;will-change:transform}
.in-stick.in-on{opacity:1;transition-duration:.05s}
.in-base,.in-knob{position:absolute;border-radius:50%;box-sizing:border-box;transform:translate(-50%,-50%)}
.in-base{width:calc(var(--in-rim)*2);height:calc(var(--in-rim)*2);background:#17204459;border:4px solid #FFF3DCd9;box-shadow:0 0 0 2.5px #17204499,inset 0 0 0 2.5px #17204466}
.in-knob{width:54px;height:54px;background:#FFE34De6;border:4px solid #172044;box-shadow:0 0 0 2.5px #FFF3DCb3,inset 0 5px 0 #FFF3DC8c}
.in-btn{position:absolute;bottom:calc(env(safe-area-inset-bottom,0px) + 20px);width:84px;height:84px;padding:0;margin:0;box-sizing:border-box;
 display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;pointer-events:auto;touch-action:none;cursor:pointer;
 border-radius:50%;border:4px solid #172044;color:#172044;font:800 11px/1 ui-rounded,"SF Pro Rounded",system-ui,sans-serif;letter-spacing:.04em;
 -webkit-appearance:none;appearance:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;
 opacity:.84;box-shadow:0 7px 0 #172044,0 0 0 2.5px #FFF3DCb3,0 7px 0 2.5px #FFF3DCb3;transition:transform .07s,box-shadow .07s,opacity .07s}
.in-btn svg{width:36px;height:36px;display:block;pointer-events:none}
.in-boost{background:#FFE34D}
.in-brake{background:#FFF3DC}
.in-btn.in-down{opacity:1;transform:translateY(5px);box-shadow:0 0 0 5px #FFE34D,0 2px 0 5px #172044}
.in-l{left:calc(env(safe-area-inset-left,0px) + 18px)}
.in-r{right:calc(env(safe-area-inset-right,0px) + 18px)}
`

export function addStyle() {
  if (document.getElementById('in-style')) return
  const el = document.createElement('style')
  el.id = 'in-style'
  el.textContent = CSS
  document.head.append(el)
}
