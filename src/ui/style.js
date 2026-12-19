// Printed toy packaging: cream card, navy ink, lemon and mint stickers. Hard edges of thick card, no soft shadows.
// index.html carries its own small copy of the loading part, because it shows before this file is here.
const CSS = `
#ui{--ink:#172044;--lemon:#FFE34D;--cobalt:#244DE8;--cream:#FFF3DC;--mint:#52F5BF;--coral:#FF6558;
 --t:env(safe-area-inset-top,0px);--b:env(safe-area-inset-bottom,0px);--l:env(safe-area-inset-left,0px);--r:env(safe-area-inset-right,0px);
 position:fixed;inset:0;z-index:2;pointer-events:none;color:var(--ink);font:700 17px/1.3 ui-rounded,"SF Pro Rounded",system-ui,sans-serif;
 -webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;-webkit-text-size-adjust:100%}
:where(#ui *){box-sizing:border-box}#ui [hidden]{display:none!important}
:where(#ui) :where(h1,p,dl,dd,ol){margin:0;padding:0;list-style:none}:where(#ui h1){outline:0;text-wrap:balance}
:where(#ui button){font:inherit;color:inherit;margin:0;-webkit-appearance:none;appearance:none;touch-action:manipulation;cursor:pointer}
:where(#ui button):focus-visible{outline:4px solid var(--cobalt);outline-offset:4px}
:where(#ui .i){width:1.5em;height:1.5em;display:block;flex:none}:where(#ui small){font-size:15px;font-weight:600}
.screen{position:absolute;inset:0;display:flex;flex-direction:column;pointer-events:auto;
 padding:calc(var(--t) + 12px) calc(var(--r) + 16px) calc(var(--b) + 22px) calc(var(--l) + 16px)}

/* buttons: thick card you push down */
#ui .b{display:flex;align-items:center;justify-content:center;gap:10px;min-height:56px;padding:6px 16px;border:4px solid var(--ink);border-radius:22px;background:var(--cream);
 font-weight:800;line-height:1.1;box-shadow:0 6px 0 var(--ink);transition:transform .07s,box-shadow .07s}
#ui .b:active{transform:translateY(5px);box-shadow:0 1px 0 var(--ink)}
#ui .b.big{min-height:66px;font-size:22px;background:var(--lemon);width:100%}
#ui .b.coral{background:var(--coral)}#ui .b.calm{background:var(--cream)}
#ui .b.round{width:56px;height:56px;padding:0;border-radius:50%;flex:none;font-size:18px}
#ui .b.plain{background:none;border-color:transparent;box-shadow:none;min-height:48px;text-decoration:underline;text-decoration-thickness:3px;text-underline-offset:4px;justify-self:center}
#ui .b.small{flex:1 1 0;min-width:0;flex-direction:column;gap:4px;padding:8px 2px;min-height:76px;font-size:15px}.b.small .i{width:30px;height:30px}
.row{display:flex;gap:10px}#ui .corner{position:absolute;z-index:1;left:calc(var(--l) + 14px);top:calc(var(--t) + 12px)}

.art{position:relative;display:block}.art img{display:block;width:100%;height:100%;object-fit:contain}.art.has>:not(img),.art.wait>:not(img){display:none}.art.wait img{opacity:0}
.art>.i{width:100%;height:100%;padding:12%}
.logo{display:block;width:100%}.word{display:block;text-align:center;font-size:54px;line-height:.95;font-weight:900;color:var(--cream)}

/* loading */
.boot{position:absolute;inset:0;background:var(--cobalt);color:var(--cream);display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:auto;overflow:hidden}
.boot .logo{width:min(88vw,400px);height:min(31vw,141px)}.boot .art{height:100%}
.strip{position:relative;width:100%;height:60px;margin:64px 0 22px;background:var(--ink);border:solid var(--cream);border-width:4px 0}
.strip i{position:absolute;left:0;right:0;top:50%;height:6px;margin-top:-3px;background:repeating-linear-gradient(90deg,#FFF3DC59 0 22px,transparent 22px 44px)}
.strip i::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,var(--mint) 0 22px,var(--ink) 22px 44px);clip-path:inset(0 calc(92% - var(--p,0)*84%) 0 0);transition:clip-path .3s}
.strip b{position:absolute;top:50%;left:calc(8% + var(--p,0)*84%);width:112px;height:112px;margin:-56px;transition:left .3s}.strip .art{height:100%;transform:rotate(42deg)}
.boot:not(.real) .strip b{animation:ui-hover 1.4s ease-in-out infinite alternate}
.bootText{font-size:22px;font-weight:800;min-height:30px;text-align:center}

/* title */
.s-title{align-items:center;justify-content:space-between}
.brand{width:min(100%,400px)}.brand .art{aspect-ratio:313/110}
.doors{width:100%;max-width:400px;display:grid;gap:20px}.doors .row{gap:8px}
#ui .b.huge{min-height:104px;border-radius:34px;border-width:5px;background:var(--lemon);font-size:46px;font-weight:900;line-height:1;gap:14px;box-shadow:0 10px 0 var(--ink),0 0 0 4px var(--cream),0 10px 0 4px var(--cream)}
#ui .b.huge:active{transform:translateY(8px);box-shadow:0 2px 0 var(--ink),0 0 0 4px var(--cream),0 2px 0 4px var(--cream)}.b.huge .i{width:50px;height:50px}.b.huge span{text-align:left}.b.huge small{display:block;font-size:18px;font-weight:700;margin-top:5px}

/* full pages: flights, planes, settings */
.s-missions,.s-planes,.s-settings{padding-bottom:0;background:#244DE8b8}
.head{display:flex;align-items:center;gap:14px;min-height:62px;color:var(--cream)}.head h1{flex:1;font-size:32px;line-height:1;font-weight:900}.head .b{color:var(--ink)}
.scroll{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;margin:8px calc(-16px - var(--r)) 0 calc(-16px - var(--l));padding:8px calc(16px + var(--r)) calc(var(--b) + 28px) calc(16px + var(--l));scrollbar-width:none}
.scroll::-webkit-scrollbar{display:none}
.chip{display:flex;align-items:center;gap:8px;height:48px;padding:0 14px 0 10px;border-radius:16px;background:var(--ink);color:var(--cream);box-shadow:0 0 0 3px var(--cream);font-size:20px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}
.tally{gap:6px}.tally .i{color:var(--lemon);width:26px}.tally b{font-size:22px}
#ui .path{position:relative;display:flex;flex-direction:column-reverse;max-width:400px;margin:0 auto}
.path>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.path>svg path{fill:none;vector-effect:non-scaling-stroke;stroke-linecap:round}
.path .under{stroke:var(--ink);stroke-width:20px}.path .flown{stroke:var(--mint);stroke-width:10px}.path .ahead{stroke:var(--cream);stroke-width:6px;stroke-dasharray:1 17}
.path li{height:120px;position:relative}
.stop{position:absolute;inset:8px 0;width:100%;border:0;background:none;padding:0;text-align:left}
.disc{position:absolute;left:calc(16% - 46px);top:6px;width:92px;height:92px;transition:transform .1s;filter:drop-shadow(0 5px 0 #172044);font-size:38px;font-weight:900;line-height:1}
.disc>.art{width:100%;height:100%;display:grid;place-items:center;background:var(--cream);padding:4px;clip-path:polygon(0 12%,12% 0,74% 0,100% 26%,100% 88%,88% 100%,12% 100%,0 88%)}.disc em{font-style:normal}
.shut .disc>.art img{opacity:.35}.disc>.i{position:absolute;left:50%;top:50%;width:44px;height:44px;margin:-24px -22px}
.disc .me{position:absolute;width:74px;height:74px;right:-28px;top:-34px;filter:drop-shadow(0 0 0 #172044)}.me .art{height:100%}
.name{position:absolute;left:calc(16% + 54px);top:50%;transform:translateY(-50%);max-width:calc(84% - 58px);background:var(--cream);border:4px solid var(--ink);border-radius:16px;padding:7px 14px 8px;font-size:20px;line-height:1.1;font-weight:800}
.name b{font-weight:800;display:block}.open .name{background:var(--lemon)}.shut .name{background:var(--ink);color:var(--cream)}
.right .disc{left:auto;right:calc(16% - 46px)}.right .name{left:auto;right:calc(16% + 54px)}.right .me{right:auto;left:-30px;transform:scaleX(-1)}
.stars{display:flex;gap:3px;margin-top:4px}.stars .i{width:24px;height:24px;stroke:var(--ink);stroke-width:3;stroke-linejoin:round;overflow:visible;color:var(--cream)}.stars .on{color:#FFC400}
.stop:active .disc,.toyRow:active .art{transform:scale(.94)}.nope{animation:ui-nope .3s}

.sheet{max-width:440px;margin:6px auto 0;background:var(--cream);border:4px solid var(--ink);border-radius:28px;overflow:hidden}
.toyRow{display:flex;width:100%;align-items:center;gap:14px;min-height:160px;padding:12px 16px 12px 12px;border:0;background:none;text-align:left}
.toyRow+.toyRow{border-top:4px dashed #17204440}.toyRow .art{width:128px;height:128px;flex:none;transition:transform .1s}
.toyRow b{display:block;font-size:24px;font-weight:900;line-height:1.1}.toyRow small{display:block;margin:4px 0 8px;line-height:1.25}
.toyRow[aria-checked=true]{background:var(--mint)}.toyRow.shut .art{filter:brightness(0);opacity:.82}
.state,.state>span{display:flex;align-items:center;gap:6px;font-weight:800}.state .i{width:20px;height:20px}
.state .yes{display:none}[aria-checked=true] .yes{display:flex}[aria-checked=true] .no{display:none}.no{text-decoration:underline;text-decoration-thickness:3px;text-underline-offset:4px}
#ui .toyRow:focus-visible,#ui .set:focus-visible,#ui .pick button:focus-visible{outline-offset:-6px}

.set{display:flex;width:100%;align-items:center;justify-content:space-between;gap:12px;min-height:66px;padding:8px 14px 8px 18px;border:0;background:none;text-align:left}
.set+.set,.set+.erase{border-top:3px solid #17204424}.what{font-size:19px;font-weight:800;line-height:1.15}.what small{display:block;margin-top:2px}
.knob{position:relative;flex:none;width:72px;height:42px;border-radius:21px;border:4px solid var(--ink);background:#17204426;transition:background .12s}
.knob::after{content:"";position:absolute;left:3px;top:3px;width:28px;height:28px;border-radius:50%;background:var(--ink);transition:transform .12s}[aria-checked=true] .knob{background:var(--mint)}[aria-checked=true] .knob::after{transform:translateX(30px)}
.pick{display:flex;flex:none;border:4px solid var(--ink);border-radius:16px;overflow:hidden}.pick button{min-width:56px;min-height:48px;padding:0 9px;border:0;background:none;font-size:16px;font-weight:800}
.pick button+button{border-left:3px solid var(--ink)}.pick [aria-checked=true]{background:var(--mint)}
.erase{display:grid;gap:12px;padding:10px 16px 18px;text-align:center}

/* cards: the header of a toy's packet */
.s-brief,.s-pause,.s-result,.s-error,.s-computer{justify-content:flex-end;align-items:center}.s-pause,.s-error,.s-computer{justify-content:center;background:#17204480}
.card{position:relative;width:100%;max-width:400px;background:var(--cream);border:4px solid var(--ink);border-radius:30px;box-shadow:0 8px 0 var(--ink);padding:20px 18px;display:grid;grid-template-columns:minmax(0,1fr);gap:14px;text-align:center}
.hanger{position:absolute;left:50%;bottom:calc(100% - 2px);width:120px;height:46px;margin-left:-60px}
.card h1{font-size:33px;line-height:1.02;font-weight:900}.say{font-size:19px;line-height:1.28;text-wrap:balance}
.jobs{display:flex;justify-content:center;gap:24px}.jobs li{position:relative;width:50px;height:50px;border-radius:50%;display:grid;place-items:center;background:var(--ink);color:var(--lemon);font-size:19px}
.chip[data-kind=water] .i,.jobs .water{color:#8fe6ff}.chip[data-kind=fire] .i,.jobs .fire{color:#ff9b47}.chip[data-kind=runway] .i,.jobs .runway{color:var(--mint)}.jobs li+li::before{content:"";position:absolute;right:calc(100% + 3px);top:50%;width:18px;border-top:5px dotted var(--ink);margin-top:-3px}
.facts{display:flex;align-items:center;justify-content:space-around;gap:8px;border-top:4px dashed #17204440;padding-top:12px}
.ride{display:flex;align-items:center;gap:10px;text-align:left;font-size:19px;line-height:1.15}.ride b{font-weight:800}.ride .art{width:84px;height:84px}.ride small{display:block}.gold{display:grid;white-space:nowrap;justify-items:center;line-height:1.1}.gold b{font-size:34px;font-weight:900;font-variant-numeric:tabular-nums}
.oops{justify-self:center;font-size:40px}.s-error .oops{color:var(--coral)}
#ui .url{font-size:19px;font-weight:800;background:var(--lemon);border:3px dashed var(--ink);border-radius:14px;padding:10px;overflow-wrap:anywhere;-webkit-user-select:text;user-select:text}

/* result */
.card.result{padding-top:0;gap:10px}.result h1{font-size:27px}.won,.more{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;min-width:0;align-content:center}
.prize{display:flex;justify-content:center;height:62px;margin-top:-22px}.prize span{position:relative;flex:none;width:90px;height:90px;margin:-20px -2px 0;transform:rotate(-9deg)}
.prize span:nth-child(2){width:112px;height:112px;margin-top:-50px;transform:none}.prize span:nth-child(3){transform:rotate(9deg)}
.prize .i{position:absolute;inset:0;width:100%;height:100%;overflow:visible;color:#b9c6ec;stroke:var(--ink);stroke-width:3.4;stroke-linejoin:round}
.prize .fill{color:var(--lemon);opacity:0}.prize .on .fill{animation:ui-star .42s cubic-bezier(.2,1.5,.4,1) calc(.35s + var(--i)*.32s) both}
.sum{display:flex;justify-content:center;align-items:center;gap:12px;min-height:58px}.total{font-size:66px;line-height:.9;font-weight:900;letter-spacing:-.03em;font-variant-numeric:tabular-nums;min-width:1.7ch}
.best{white-space:nowrap;background:var(--coral);border:3px solid var(--ink);border-radius:12px;padding:4px 10px;font-size:18px;font-weight:900;transform:rotate(-5deg)}
.took{display:flex;justify-content:center;gap:18px;font-size:18px;font-weight:800;font-variant-numeric:tabular-nums}.took span{display:flex;align-items:center;gap:5px}.took .i{width:20px;height:20px}
.parts{display:grid;gap:5px}.parts div{display:grid;grid-template-columns:112px 1fr 26px;align-items:center;text-align:left;font-size:16px}.parts dd:last-child{text-align:right;font-weight:900;font-variant-numeric:tabular-nums}
.parts i{display:block;height:16px;border:3px solid var(--ink);border-radius:8px;overflow:hidden;background:#17204418}.parts b{display:block;height:100%;background:var(--cobalt);transform-origin:0 0;transform:scaleX(var(--to));animation:ui-grow .5s ease-out calc(.5s + var(--i)*.12s) both}
#ui .tip{background:var(--ink);color:var(--cream);border-radius:14px;padding:9px 12px;font-size:17px;line-height:1.22;text-wrap:balance}
.news{display:flex;justify-content:center;align-items:center;gap:6px;font-weight:800;line-height:1.15}.news .i{color:#FFC400;stroke:var(--ink);stroke-width:3;overflow:visible}
#ui .two .b{flex:1 1 0;width:auto;padding:4px 8px;gap:7px}#ui .two .hook{flex-grow:1.5;white-space:nowrap}.two .b .i{width:26px}#ui .two .calm{font-size:20px;white-space:nowrap}.two [data-act=again].calm .i{display:none}
#ui .result .plain{min-height:44px;margin:0 0 -12px;font-size:17px}
.sad{margin-bottom:8px;transform:rotate(-1.5deg)}

/* in flight */
.s-flying{pointer-events:none;padding:calc(var(--t) + 12px) calc(var(--r) + 14px) 0 calc(var(--l) + 14px)}
.top{display:flex;align-items:center;gap:12px}#ui .top .b{pointer-events:auto;margin-left:auto}.job{min-width:114px;color:var(--cream)}.job .i{width:28px;height:28px;color:var(--lemon)}
.time{padding:0 14px}.time.late{color:#ffb3ab}.pips{display:flex;align-items:center;gap:5px;height:14px;margin:7px 0 0 4px}.pips i{width:13px;height:13px;border-radius:50%;background:var(--ink);border:3px solid var(--cream)}.pips .done{background:var(--mint);border-color:var(--ink)}.pips .now{width:26px;border-radius:7px;background:var(--lemon);border-color:var(--ink)}
.guide{flex:none;margin-top:10px;width:292px;height:100px;display:flex;align-items:center;gap:10px;padding:6px 16px 6px 6px;border-radius:50px 22px 22px 50px;background:var(--ink);color:var(--cream);box-shadow:0 0 0 3px var(--cream)}
.guide svg{width:88px;height:88px;flex:none;border-radius:50%;background:#3c4b8f}.way{fill:#172044}.mid{stroke:var(--cream);stroke-width:2.5;stroke-dasharray:7 6;opacity:.5}.aim{fill:none;stroke:var(--mint);stroke-width:5}
.guide g path{fill:var(--lemon);stroke:var(--ink);stroke-width:5;paint-order:stroke;stroke-linejoin:round}.guide[data-tone=good] .aim{fill:#52f5bf66}
.tell{flex:1;min-width:0}.tell p{height:46px;display:flex;align-items:center;font-size:19px;line-height:1.15;font-weight:800}.guide[data-tone=good] p{color:var(--mint)}.guide[data-tone=fix] p{color:var(--lemon)}.guide[data-tone=bad] p{color:#ff9a90}
.speed{display:flex;align-items:center;gap:8px;margin-top:4px}.speed i{position:relative;flex:1;height:10px;border-radius:5px;background:linear-gradient(90deg,var(--mint) 50%,var(--coral) 50%)}.speed b{position:absolute;top:-5px;width:8px;height:20px;margin-left:-4px;border-radius:4px;background:var(--cream);box-shadow:0 0 0 3px var(--ink)}
.off{position:absolute;left:0;top:0;width:0;height:0}.off .i{position:absolute;left:-32px;top:-32px;width:64px;height:64px;color:var(--mint);stroke:var(--ink);stroke-width:5;paint-order:stroke;stroke-linejoin:round;overflow:visible}
.coach{align-self:center;width:min(330px,100%);min-height:64px;margin-top:10px;display:flex;align-items:center;gap:12px;background:var(--cream);border:4px solid var(--ink);border-radius:18px;padding:8px 14px;font-size:18px;font-weight:800;line-height:1.2;opacity:0;transition:opacity .2s}.coach.on{opacity:1}
.thumb{position:relative;flex:none;width:84px;height:40px;border-radius:20px;background:#17204433}.thumb::after{content:"";position:absolute;left:50%;top:50%;width:36px;height:36px;margin:-18px;border-radius:50%;background:var(--lemon);border:4px solid var(--ink);animation:ui-drag 1.1s ease-in-out infinite alternate}
.toast{position:absolute;left:50%;top:calc(var(--t) + 216px);max-width:min(320px,86vw);width:max-content;transform:translate(-50%,-8px) rotate(-2deg);background:var(--cream);border:4px solid var(--ink);border-radius:18px;padding:9px 18px;font-size:21px;line-height:1.15;font-weight:900;text-align:center;opacity:0;transition:opacity .15s,transform .15s}
.toast.on{opacity:1;transform:translate(-50%,0) rotate(-2deg)}.toast.good,.toast.step{background:var(--mint)}.toast.warn{background:var(--coral)}.toast:empty{display:none}

@media (max-width:350px){.head h1{font-size:28px}.toyRow{gap:10px}.toyRow .art{width:100px;height:100px}.set{padding:8px 10px 8px 14px}.pick button{padding:0 5px;min-width:42px;font-size:14px}.what{font-size:18px}.name{font-size:18px}
 #ui .two .b{font-size:19px}#ui .two .calm{font-size:18px}.two .calm .i{display:none}.two .b .i{width:24px}.top{gap:10px}#ui .b.small{font-size:13px}.ride{gap:6px;font-size:17px}.ride .art{width:64px;height:64px}}
@media (max-height:600px){.card{gap:11px;padding:16px}.card.result,.won,.more{gap:7px}.total{font-size:52px}.sum{min-height:44px;gap:8px}.best{font-size:14px;padding:3px 6px}#ui .tip{font-size:16px;padding:7px 10px}}
@media (max-height:600px) and (orientation:portrait){.won{grid-template-columns:auto auto;justify-content:center;column-gap:16px}.prize,.won h1{grid-column:1/-1}.result h1{font-size:22px}.took{flex-direction:column;justify-content:center;gap:2px;font-size:17px}
 .prize{height:48px}.prize span{width:72px;height:72px}.prize span:nth-child(2){width:88px;height:88px;margin-top:-42px}#ui .result .big{min-height:58px}}
@media (orientation:landscape) and (max-height:480px){
 .s-title{flex-direction:row;gap:28px}.brand{width:48%}.doors{max-width:330px;gap:18px}#ui .b.huge{min-height:92px}
 .boot .logo{width:250px;height:88px}.strip{margin:40px 0 12px}
 .hanger{display:none}.s-brief .card{max-width:560px;gap:7px;padding:10px 16px}.s-brief .card h1,.s-computer h1{font-size:28px}.s-computer .oops{display:none}.s-brief .facts{padding-top:6px}.s-brief .ride .art{width:56px;height:56px}#ui .s-brief .big{min-height:56px}.jobs li{width:40px;height:40px;font-size:16px}
 .s-error .card,.s-computer .card,.s-pause .card{max-width:470px;gap:9px}.oops{font-size:26px}
 .s-result{justify-content:center;padding-bottom:calc(var(--b) + 10px)}.card.result{max-width:600px;grid-template-columns:200px 1fr;gap:20px;padding:14px 18px 12px}.result h1{font-size:23px}.prize{margin-top:0;height:84px}.prize span{margin-top:6px;width:72px;height:72px}.prize span:nth-child(2){width:88px;height:88px;margin-top:-8px}
 .sheet:not(.list){max-width:none;display:flex}.toyRow{flex-direction:column;min-height:0;text-align:center;gap:2px}.toyRow+.toyRow{border-top:0;border-left:4px dashed #17204440}.toyRow .art{width:92px;height:92px}.state{justify-content:center}
 .sheet.list{max-width:560px}.toast{top:calc(var(--t) + 14px)}.coach{position:absolute;top:calc(var(--t) + 12px);left:50%;width:300px;margin:0 0 0 -130px}}

@keyframes ui-hover{from{transform:translateX(-8px)}to{transform:translateX(26px)}}
@keyframes ui-star{from{opacity:0;transform:scale(2.4) rotate(40deg)}to{opacity:1;transform:none}}
@keyframes ui-grow{from{transform:scaleX(0)}}
@keyframes ui-drag{from{transform:translateX(-22px)}to{transform:translateX(22px)}}
@keyframes ui-nope{25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}
#ui.still *,#ui.still *::after{animation-duration:.01s!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:.01s!important}
`

export function addStyle() {
  if (document.getElementById('ui-style')) return
  const el = document.createElement('style')
  el.id = 'ui-style'
  el.textContent = CSS
  document.head.append(el)
}
