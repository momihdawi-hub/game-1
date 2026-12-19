// Only what AR adds to the look of src/ui/style.js: one message, one main button, tags on found things.
// --out: the viewer's own exit button sits at the top, left or right; nothing of ours above this line can be touched.
const CSS = `
#ui{--out:calc(var(--t) + 100px)}
html,body{margin:0;height:100%;overflow:hidden;background:#244DE8;overscroll-behavior:none}
#view{position:fixed;inset:0;width:100%;height:100%;display:block}
#glass{position:absolute;inset:0;pointer-events:auto;touch-action:none}
#tags{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.tag{position:absolute;left:0;top:0;pointer-events:auto;min-height:44px;padding:0 14px;background:var(--cream);border:3px solid var(--ink);border-radius:22px;font-size:17px;font-weight:900;white-space:nowrap;will-change:transform}
.tag.on{background:var(--mint)}
#hud{position:absolute;inset:0;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:10px;padding:var(--out) calc(var(--r) + 14px) calc(var(--b) + 20px) calc(var(--l) + 14px)}
#hud button{pointer-events:auto}
.arTop{display:flex;width:100%;align-items:flex-start;gap:10px;min-height:48px}.arTop .fill{flex:1}
.arTop .chip{font-size:17px;max-width:100%}.arTop .chip .i{color:var(--lemon);width:24px;height:24px}.arTop .chip small{color:var(--mint);font-weight:800}
#ui .arTop .b.round{width:52px;height:52px;min-height:52px}
.arSay{max-width:340px;background:var(--cream);border:4px solid var(--ink);border-radius:20px;padding:9px 18px;font-size:21px;line-height:1.15;font-weight:900;text-align:center;text-wrap:balance}
.arSay.good{background:var(--mint)}.arSay.warn{background:var(--lemon)}.arSay.bad{background:var(--coral)}
.arGap{flex:1}
.arFound{background:var(--ink);color:var(--cream);box-shadow:0 0 0 3px var(--cream);border-radius:16px;padding:8px 14px;font-size:17px;line-height:1.2;font-weight:800;text-align:center;max-width:100%;text-wrap:balance}
.arMain{width:100%;max-width:380px;display:grid;gap:12px}.arMain .row .b{flex:1 1 0;min-width:0;font-size:17px;min-height:52px;white-space:nowrap;padding:4px 8px}
#ui .arMain .b:disabled{background:#d8d0bf;color:#6d7080}
.arBar{height:20px;border:4px solid var(--ink);border-radius:12px;background:var(--cream);overflow:hidden;box-shadow:0 0 0 2px var(--cream)}.arBar i{display:block;height:100%;background:var(--mint);transform-origin:0 0;transition:transform .3s}
#mini{position:absolute;left:calc(var(--l) + 14px);width:132px;height:132px;border-radius:24px;border:4px solid var(--ink);box-shadow:0 0 0 3px var(--cream);background:#dfe6ff}
.fly #mini{top:calc(var(--out) + 62px)}.scan #mini{bottom:calc(var(--b) + 206px)}
#aim{position:absolute;left:50%;top:50%;width:64px;height:64px;margin:-32px;pointer-events:none}#aim path{fill:none;stroke:var(--ink);stroke-width:7;stroke-linecap:round}#aim path+path{stroke:var(--lemon);stroke-width:3.5}#aim.good path+path{stroke:var(--mint)}
.fly .arMain{max-width:none;width:calc(100% - 208px);margin-bottom:6px}.fly .arMain .b{min-height:52px;font-size:16px;padding:4px 8px}
#where{position:absolute;left:0;top:0;width:0;height:0}#where .i{position:absolute;left:-32px;top:-32px;width:64px;height:64px;color:var(--lemon);stroke:var(--ink);stroke-width:5;paint-order:stroke;stroke-linejoin:round;overflow:visible}
#sheet{position:absolute;inset:0}#sheet:empty{display:none}
#sheet .screen{padding-top:var(--out)}.s-page{background:var(--cobalt);color:var(--cream);align-items:center;gap:16px;overflow-y:auto;touch-action:pan-y}.s-page>*{width:100%;max-width:400px;flex:none}
#sheet .s-page{padding-top:calc(var(--t) + 76px)}.s-page h1{font-size:44px;line-height:.95;font-weight:900;letter-spacing:-1px;color:var(--lemon);text-wrap:balance}
.s-page .b{color:var(--ink)}.s-page .plain{color:var(--cream)}#ui .s-page small{font-size:15px;line-height:1.3;text-align:center;text-wrap:balance}.s-page .say{text-align:left}
a.b{text-decoration:none}
.steps{display:grid;gap:10px}.steps li{display:flex;align-items:center;gap:14px;background:var(--cream);color:var(--ink);border:4px solid var(--ink);border-radius:22px;padding:8px 14px 8px 8px;font-size:18px;line-height:1.15;font-weight:800}
.steps svg{width:74px;height:74px;flex:none;border-radius:14px;background:#b9c9ff}.steps small{display:block}#ui .steps small{text-align:left}
.s-card{justify-content:flex-end;align-items:center}.s-card .card{max-height:100%;overflow-y:auto;scrollbar-width:none;touch-action:pan-y}.s-card.dim{background:#17204480;justify-content:center}
.names{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}#ui .names .b{padding:2px;font-size:15px;min-height:52px;border-width:3px;border-radius:16px;box-shadow:0 4px 0 var(--ink)}#ui .names .b.on{background:var(--mint)}
.plan{display:block;width:100%;height:190px;border-radius:20px;border:4px solid var(--ink);background:#dfe6ff}
.word3{display:flex;justify-content:space-between;gap:4px}
#ui .text{width:100%;height:120px;font:600 16px/1.3 ui-monospace,monospace;border:3px dashed var(--ink);border-radius:14px;background:#fff;color:var(--ink);padding:8px;-webkit-user-select:text;user-select:text}
.card .prize{margin-top:-6px}
`;
export function addArStyle() { if (document.getElementById('ar-style')) return; const el = document.createElement('style'); el.id = 'ar-style'; el.textContent = CSS; document.head.append(el); }
