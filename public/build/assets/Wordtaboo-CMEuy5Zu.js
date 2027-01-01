import{j as n,c0 as S,aJ as T,cu as f,b$ as B,bZ as N,b_ as h,bT as A,be as K,bd as C}from"./index-DXQcIBhS.js";import{d as W,e as E,R as F,a8 as x,P as D}from"./boot-Bc5aHYnm.js";import{c as R,u as v,a as M,A as y,t as G,v as b,i as m,g as H,j as O,f as g,k as I,w as L,o as U,p as Y,D as q,E as $,C as _,B as J,P as V,s as Z,r as Q,q as X}from"./parts-1mV7KTPJ.js";import"./preload-helper-DfRI6vxC.js";import"./main-BJfc20wb.js";import"./QuestionViews-Cd8NH5X9.js";import"./questions-DYeNu7kh.js";const ee={tr:`Kitap|okumak, sayfa, kütüphane, yazar, roman
Şemsiye|yağmur, ıslanmak, açmak, el, hava
Futbol|top, gol, takım, kale, saha
Okul|öğrenci, öğretmen, ders, sınıf, zil
Dondurma|soğuk, yaz, külah, tatlı, yemek
Doktor|hasta, hastane, ilaç, muayene, iğne
Uçak|uçmak, pilot, hava, kanat, havaalanı
Saat|zaman, dakika, kol, akrep, kaç
Telefon|aramak, konuşmak, mesaj, cep, çalmak
Buzdolabı|mutfak, soğuk, yiyecek, kapı, süt
Ayna|bakmak, cam, yüz, görüntü, yansıma
Kardan Adam|kış, havuç, burun, beyaz, yapmak
Bisiklet|pedal, tekerlek, binmek, sürmek, zincir
Fil|hortum, büyük, hayvan, gri, kulak
Deniz|su, mavi, yüzmek, dalga, tuzlu
Öğretmen|okul, ders, sınıf, öğrenci, anlatmak
Arı|bal, çiçek, kovan, sokmak, vızıldamak
Pasta|doğum günü, mum, dilim, tatlı, krema
Ekmek|fırın, un, yemek, buğday, dilim
Güneş|sıcak, ışık, gökyüzü, sarı, gündüz
Gökkuşağı|renk, yağmur, yedi, gökyüzü, güneş
Kütüphane|kitap, okumak, sessiz, raf, ödünç
Diş Fırçası|macun, ağız, temiz, sabah, beyaz
Penguen|kutup, buz, kuş, siyah, yürümek
Harita|ülke, yer, bulmak, atlas, yol
Köprü|geçmek, nehir, araba, boğaz, üst
Ressam|boya, fırça, tablo, resim, çizmek
Bayrak|ülke, direk, dalgalanmak, kırmızı, ay yıldız
Karınca|küçük, çalışkan, yuva, böcek, siyah
Uzay|gezegen, roket, astronot, yıldız, boşluk
Tren|ray, vagon, istasyon, makinist, yolculuk
Gözlük|görmek, göz, cam, takmak, numara
Piknik|sepet, ağaç, yemek, örtü, kır
Hazine|altın, sandık, harita, korsan, gömmek
Çadır|kamp, uyumak, kurmak, doğa, kumaş
Mıknatıs|çekmek, demir, kutup, metal, yapışmak
Fotoğraf|çekmek, makine, resim, gülümsemek, albüm
İtfaiyeci|yangın, su, hortum, kırmızı, söndürmek
Dünya|gezegen, yaşamak, yuvarlak, dönmek, küre
Rüya|uyku, gece, görmek, kâbus, yatak`,en:`Book|read, page, library, author, story
Umbrella|rain, wet, open, hold, weather
Football|ball, goal, team, kick, pitch
School|pupil, teacher, lesson, class, bell
Ice Cream|cold, summer, cone, sweet, eat
Doctor|ill, hospital, medicine, patient, nurse
Aeroplane|fly, pilot, sky, wing, airport
Clock|time, minute, hands, wall, tick
Telephone|call, talk, text, mobile, ring
Fridge|kitchen, cold, food, door, milk
Mirror|look, glass, face, see, reflection
Snowman|winter, carrot, nose, white, build
Bicycle|pedal, wheel, ride, chain, two
Elephant|trunk, big, animal, grey, ears
Sea|water, blue, swim, wave, salt
Teacher|school, lesson, class, pupil, explain
Bee|honey, flower, hive, sting, buzz
Cake|birthday, candle, slice, sweet, bake
Bread|bakery, flour, eat, slice, toast
Sun|hot, light, sky, yellow, day
Rainbow|colour, rain, seven, sky, arch
Library|book, read, quiet, shelf, borrow
Toothbrush|paste, mouth, clean, morning, white
Penguin|ice, bird, black, waddle, south
Map|country, place, find, atlas, road
Bridge|cross, river, car, over, water
Painter|paint, brush, picture, art, colour
Flag|country, pole, wave, colours, wind
Ant|small, busy, nest, insect, black
Space|planet, rocket, astronaut, star, empty
Train|track, carriage, station, driver, journey
Glasses|see, eyes, lens, wear, nose
Picnic|basket, grass, food, blanket, outside
Treasure|gold, chest, map, pirate, bury
Tent|camp, sleep, pitch, outdoors, canvas
Magnet|attract, iron, pole, metal, stick
Photo|take, camera, picture, smile, album
Firefighter|fire, water, hose, red, rescue
Earth|planet, live, round, spin, globe
Dream|sleep, night, see, nightmare, bed`},ae=e=>ee[e==="tr"?"tr":"en"].split(`
`).map((a,t)=>{const[r,o]=a.split("|");return{id:`r${t}`,word:r,banned:o.split(", ")}}),te={...R,paper:["Kartlar","Cards"],deck:["Kelimeler","Words"],ready:["Hazır","Ready Made"],own:["Benimkiler","My Own"],both:["Hepsi","All"],begin:["Turu Başlat","Start Round"],right:["Bildi","Got It"],taboo:["Yasak Kelime","Taboo Word"],pass:["Pas","Pass"],hide:["Kelimeyi Gizle","Hide Word"],show:["Kelimeyi Göster","Show Word"],rounds:["Tur Sayısı","Rounds"],round:["{n}. Tur / {all}","Round {n} of {all}"],passes:["Kalan pas: {n}","Passes left: {n}"],after:["{name} bu turda {n} puan aldı.","{name} scored {n} this round."],how:["Anlatan oyuncu kelimeyi, altındaki yasak kelimeleri söylemeden anlatır. Takımı ekrana arkasını dönsün.","The speaker explains the word without the forbidden ones below it. The team turns its back to the screen."],secretWord:["Kelime gizli","The word is hidden"],dont:["Söylemek Yasak","Do Not Say"],word:["Anlatılacak Kelime","Word To Explain"],banned:["Yasak Kelimeler (Virgülle)","Forbidden Words (With Commas)"],addWord:["Kelime Ekle","Add Word"],ownHint:["Kendi kelimelerinizi yazın; oyunda “Benimkiler” ya da “Hepsi” seçiliyken çıkarlar.","Write words of your own; they come up when “My Own” or “All” is chosen."],none:["Bu destede kelime yok. Düzenle görünümünden ekleyin ya da hazır desteyi seçin.","There are no words in this deck. Add some in the Edit view, or choose the ready-made deck."],restart:["Yeni Oyun","New Game"]},k=["ready","own","both"],p=[30,60,90,120],c=3,w=e=>({id:typeof(e==null?void 0:e.id)=="string"?e.id.slice(0,40):x(),word:String((e==null?void 0:e.word)??"").slice(0,60),banned:(Array.isArray(e==null?void 0:e.banned)?e.banned:[]).slice(0,8).map(a=>String(a??"").slice(0,40))}),u=e=>[...e.deck!=="own"?ae(e.lang):[],...e.deck!=="ready"?e.own.filter(a=>a.word.trim()):[]];function ne(e){const a=u(e);return a.length?Z(Q(e.seed),a)[e.at%a.length]:null}const d=e=>({...e,seed:X(),at:0,turn:0,round:1,phase:"wait",got:0,passes:c,clock:m(e.seconds),teams:e.teams.map(a=>({...a,score:0}))}),re=e=>({...e,phase:"after",at:e.at+1,clock:m(0)}),se={id:"wordtaboo",words:te,initial:e=>d({lang:e==="tr"?"tr":"en",mode:"play",deck:"ready",own:[],teams:b(2,e),seconds:60,rounds:3,hidden:!1}),check(e){const a=(t,r)=>Number.isInteger(t)&&t>=0&&t<=r;return!["play","edit","paper"].includes(e.mode)||!k.includes(e.deck)||!Array.isArray(e.own)||!L(e.teams,2,6)||!U(e.seed)||!a(e.at,1e6)||!e.teams[e.turn]||!a(e.round,10)||!p.includes(e.seconds)||![1,2,3,4,5].includes(e.rounds)||!["wait","play","after","end"].includes(e.phase)||!Number.isInteger(e.got)||!a(e.passes,c)||!Y(e.clock)?null:{lang:e.lang==="tr"?"tr":"en",mode:e.mode,deck:e.deck,own:e.own.slice(0,200).map(w),teams:e.teams,seconds:e.seconds,rounds:e.rounds,hidden:e.hidden===!0,seed:e.seed,at:e.at,turn:e.turn,round:e.round,phase:e.phase,got:e.got,passes:e.passes,clock:e.clock}},reduce(e,a,t){const r=e.phase==="play"&&e.clock.ends!==null,o=s=>({...e,at:e.at+1,got:e.got+s,teams:y(e.teams,e.turn,s)});switch(a){case"mode":return["play","edit","paper"].includes(t)&&t!==e.mode?{...e,mode:t}:e;case"begin":{if(!u(e).length)return e;if(e.phase==="wait")return{...e,phase:"play",got:0,passes:c,clock:g(e.seconds)};if(e.phase!=="after")return e;const s=e.turn===e.teams.length-1;return s&&e.round>=e.rounds?{...e,phase:"end"}:{...e,turn:s?0:e.turn+1,round:s?e.round+1:e.round,phase:"wait",got:0,passes:c,clock:m(e.seconds)}}case"right":return r?o(1):e;case"taboo":return r?o(-1):e;case"pass":return r&&e.passes>0?{...e,at:e.at+1,passes:e.passes-1}:e;case"clock":return e.phase!=="play"?e:{...e,clock:r?O(e.clock):g(Math.max(1,I(e.clock)))};case"timeup":return e.phase==="play"&&H(e.clock)?re(e):e;case"hidden":return typeof t=="boolean"&&t!==e.hidden?{...e,hidden:t}:e;case"deck":return k.includes(t)&&t!==e.deck?d({...e,deck:t}):e;case"seconds":return p.includes(t)&&t!==e.seconds?{...e,seconds:t,clock:e.phase==="wait"?m(t):e.clock}:e;case"rounds":return[1,2,3,4,5].includes(t)&&t!==e.rounds&&t>=e.round?{...e,rounds:t}:e;case"teams":return[2,3,4,5,6].includes(t)&&t!==e.teams.length?d({...e,teams:b(t,e.lang,e.teams)}):e;case"team":{const s=G(e.teams,t);return s===e.teams?e:{...e,teams:s}}case"point":return e.teams[t==null?void 0:t.n]&&[1,-1].includes(t.by)?{...e,teams:y(e.teams,t.n,t.by)}:e;case"own":return Array.isArray(t)?{...e,own:t.slice(0,200).map(w)}:e;case"restart":return d(e);default:return e}},controls(e,a){const t=(i,z,P=e[i])=>({id:i,type:"choice",label:a(i),value:P,options:z}),r=t("mode",["play","edit","paper"].map(i=>({id:i,label:a(i)}))),o=t("deck",k.map(i=>({id:i,label:a(i)})));if(e.mode!=="play")return[r,o];const s={id:"restart",type:"button",label:a("restart"),icon:S,main:e.phase==="end",confirm:e.phase==="end"?void 0:a("againAsk")};if(e.phase==="end")return[r,s];const l=e.clock.ends!==null;return e.phase==="play"?[r,{id:"right",type:"button",label:a("right"),icon:T,main:!0,disabled:!l},{id:"taboo",type:"button",label:a("taboo"),icon:f,disabled:!l},{id:"pass",type:"button",label:a("pass"),icon:B,disabled:!l||!e.passes},{id:"clock",type:"button",label:a(l?"pause":"resume"),icon:l?N:h},{id:"hidden",type:"toggle",label:a("hide"),value:e.hidden}]:[r,{id:"begin",type:"button",label:a(e.phase==="wait"?"begin":"next"),icon:e.phase==="wait"?h:A,main:!0,disabled:!u(e).length},o,t("seconds",p.map(i=>({id:i,label:a("sec",{n:i})}))),t("rounds",[1,2,3,4,5].map(i=>({id:i,label:String(i)}))),t("teams",[2,3,4,5,6].map(i=>({id:i,label:String(i)})),e.teams.length),s]},quiet:["mode","timeup"],secret:!0,view:e=>({...e,mode:"play",hidden:!0,seed:1,at:0,own:[]})},j=({one:e,w:a})=>n.jsxs(n.Fragment,{children:[n.jsx("b",{children:e.word}),n.jsxs("small",{children:[n.jsx(f,{"aria-hidden":"true"}),a("dont")]}),n.jsx("ul",{children:e.banned.filter(t=>t.trim()).map((t,r)=>n.jsx("li",{children:t},r))})]});function oe({tool:e}){const{state:a,act:t,w:r}=e,o=a.teams[a.turn],s=e.watching?null:ne(a);return a.phase==="end"?n.jsx(q,{teams:a.teams}):n.jsxs(n.Fragment,{children:[n.jsx($,{teams:a.teams,turn:a.turn,onPoint:e.watching?null:(l,i)=>t("point",{n:l,by:i})}),n.jsxs("div",{className:"su-top",children:[n.jsxs("p",{children:[r("round",{n:a.round,all:a.rounds}),a.phase==="play"&&` · ${r("passes",{n:a.passes})}`]}),n.jsx(_,{clock:a.clock,total:a.seconds})]}),a.phase==="play"?n.jsx("div",{className:"su-taboo","data-hidden":!s||a.hidden||void 0,children:s&&!a.hidden?n.jsx(j,{one:s,w:r}):n.jsxs(n.Fragment,{children:[n.jsx(K,{"aria-hidden":"true"}),n.jsx("p",{children:r("secretWord")}),s&&n.jsxs("button",{type:"button",className:"chip",onClick:()=>t("hidden",!1),children:[n.jsx(C,{"aria-hidden":"true"}),r("show")]})]})}):n.jsxs("div",{className:"su-ask su-taboo-wait",children:[a.phase==="after"?n.jsx("p",{className:"kit-big",role:"status",children:r("timeUp")}):n.jsx("p",{className:"kit-big",children:r("turn",{name:o.name})}),n.jsx("p",{className:"su-over",children:a.phase==="after"?r("after",{name:o.name,n:a.got}):!e.watching&&!s?r("none"):r("how")})]})]})}function ie({tool:e}){const{state:a,act:t,w:r}=e;return n.jsxs("div",{className:"su-form",children:[n.jsx(J,{teams:a.teams,onName:o=>t("team",o)}),n.jsx("p",{className:"tool-hint",children:r("ownHint")}),n.jsx(F,{items:a.own,max:200,addLabel:r("addWord"),make:()=>({id:x(),word:"",banned:[]}),onChange:o=>t("own",o),render:(o,s)=>n.jsxs("div",{className:"su-glossary-row",children:[n.jsx("input",{className:"tool-input",value:o.word,maxLength:60,"aria-label":r("word"),placeholder:r("word"),onChange:l=>s({...o,word:l.target.value})}),n.jsx("input",{className:"tool-input",value:o.banned.join(","),maxLength:300,"aria-label":r("banned"),placeholder:r("banned"),onChange:l=>s({...o,banned:l.target.value.split(",").slice(0,8)})})]})})]})}function le({s:e,w:a}){const t=u(e);if(!t.length)return n.jsx("p",{className:"kit-empty",children:a("none")});const r=Array.from({length:Math.ceil(t.length/9)},(o,s)=>n.jsx("div",{className:"su-cut su-taboo-sheet",style:{gridTemplate:"repeat(3, 354px) / repeat(3, 244px)","--tone":"#b91c1c"},children:t.slice(s*9,s*9+9).map(l=>n.jsx("div",{children:n.jsx("div",{className:"su-taboo-card",children:n.jsx(j,{one:l,w:a})})},l.id))},s));return n.jsx(V,{children:n.jsx(D,{pages:r})})}function ye(){const e=W(se);v(e);const{state:a,w:t}=e,r=e.watching?"play":a.mode;return n.jsxs(E,{tool:e,keep:r!=="play",sheets:r==="paper",picture:r!=="edit",controls:["mode"],children:[n.jsx(M,{tool:e}),r==="play"?n.jsx(oe,{tool:e}):r==="edit"?n.jsx(ie,{tool:e}):n.jsx(le,{s:a,w:t})]})}export{se as def,ye as default,ne as wordNow};
