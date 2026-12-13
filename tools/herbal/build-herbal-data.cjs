// tools/herbal/herbal-foods.json(2026-12-13 동의보감 탕액편·본초강목·소문 조사, 출처 칸 포함) → report/v2/herbal-foods-data.js(고객 화면용). 다시 만들기: node tools/herbal/build-herbal-data.cjs .
const fs=require('fs');const d=JSON.parse(fs.readFileSync(__dirname+'/herbal-foods.json','utf8'));
const CAT={'차':'tea','양념':'spice','고기':'meat'};
const T2E={'신':'목','쓴':'화','단':'토','매운':'금','짠':'수'};
// 옛 책끼리, 또는 옛 책과 요즘 설명이 성질을 반대로 말하는 음식 — 몸 온도로 고르는 데 쓰지 않는다
const CONTEST=['찹쌀','보리','돼지고기','박하','구기자','복숭아','산사','파','배추','호두','은행','목이버섯','쇠고기','검은콩','순무','김'];
const HARD=/각기|황달|부종|혹과|멍울|천식|경기|허로|출혈|태를|유산|습비|풍기|냉병|부스럼|병들어 죽은|음을 강|영위|두통|감기|기침|숨참|숨이 차|저리|저림|허열|오한|발열|열병|산모|산후|다친 사람|뱃속 덩어리|종기|고름|치질|누창|황달|피를 토|어혈|젖멍울|이질|곽란|단독|풍진|벌레|독|산후|광물|쥐가 나|덩어리|물이 찬|헛배|배앓이|토하|설사|구역/;
const PLAIN=[[/세 가지 소갈/g,'심한 갈증'],[/소갈/g,'심한 갈증'],[/번갈/g,'답답한 갈증'],[/번열/g,'답답한 열'],[/묵은 담/g,'묵은 가래'],[/담열/g,'가래와 열'],[/담을/g,'가래를'],[/담이/g,'가래가'],[/오장/g,'몸속 장기'],[/장위|장과 위/g,'위와 장'],[/비위/g,'소화 기관'],[/비를 기르/g,'소화 기운을 기르'],[/비의 기운/g,'소화 기운'],[/정을 더한/g,'기력을 더한'],[/정을 기른/g,'기력을 기른'],[/과 정을 보한/g,'과 기력을 보한'],[/양기를/g,'기력을'],[/양기가/g,'기력이'],[/기를 동하게 한/g,'속을 들뜨게 한'],[/기를 조금 동하게 한/g,'속을 조금 들뜨게 한'],[/기를 동하고/g,'속을 들뜨게 하고'],[/기를 막으니/g,'속을 더부룩하게 하니'],[/기를 막을/g,'속을 더부룩하게 할'],[/기를 크게 내리/g,'뭉친 기운을 크게 내리'],[/간의 기운과 정을/g,'간의 기운을'],[/\s*\((?:본초강목[^)]*|원문[^)]*|오미 규칙[^)]*|성질이 차므로[^)]*|기혈)\)/g,''],[/열두 경맥을|경맥을|혈맥을/g,'피 흐름을'],[/혈맥/g,'피 흐름'],[/한열/g,'으슬으슬 추웠다 더웠다 하는 것'],[/근골/g,'뼈와 힘줄'],[/골수/g,'뼛속'],[/풍습/g,'찬 습기로 쑤시는 것'],[/기를 내리/g,'뭉친 기운을 내리'],[/기가 동한/g,'속이 들뜬'],[/기가 막히/g,'속이 더부룩하'],[/진액/g,'몸의 물기'],[/허해서 지친/g,'기운이 빠져 지친'],[/정신을 상하/g,'기운을 흩뜨리'],[/누런콩\(黃大豆\)은 /g,''],[/검은콩\(黑大豆\)은 /g,''],[/^\([^)]*\)\s*/,'']];
const JOSA=[['장기을','장기를'],['장기이','장기가'],['위와 장를','위와 장을'],['소화 기관가','소화 기관이'],['소화 기관를','소화 기관을'],['가래을','가래를'],['뼛속를','뼛속을']];
function plain(s){s=String(s||'').trim();if(!s)return '';PLAIN.forEach(([a,b])=>{s=s.replace(a,b);});JOSA.forEach(([a,b])=>{s=s.split(a).join(b);});return s;}
function yo(s){s=s.replace(/고 적혀 있고, /g,'고 적혀 있고, ').replace(/고 적혀 있다\.$/,'고 적혀 있어요.').replace(/다고 한다\.$/,'다고 해요.').replace(/라고 한다\.$/,'라고 해요.').replace(/다고 덧붙인다\.$/,'다고 덧붙여요.').replace(/내용이 적혀 있다\.$/,'내용이 적혀 있어요.').replace(/경계한다\.$/,'경계해요.');return s;}
// 문장(쉼표로 이은 절 포함)을 나눠 어려운 병 이름이 든 절은 뺀다
function clean(s){s=plain(s);if(!s)return '';if(!HARD.test(s))return yo(s);
  const parts=s.replace(/\.$/,'').split(/, (?=[^,]*(?:고 하며|고 하고|하나|지만|며))/);const keep=parts.filter(p=>!HARD.test(p));if(!keep.length)return '';
  let t=keep.join(', ');if(!/(다|요)$/.test(t)){return '';}return yo(t+'.');}
function caution(s){s=plain(s);if(!s||/독/.test(s))return '';s=s.split(/;\s*/).filter(p=>!HARD.test(p)).map(p=>p.replace(/\.?$/,'.')).map(one).join(' ');return s.trim();}
function one(s){return s.replace(/아이는 적게\.$/,'아이는 적게 먹는 게 좋아요.').replace(/사람은 적게\.$/,'사람은 적게 먹는 게 좋아요.').replace(/먹지 않는다\./,'먹지 않는 게 좋아요.').replace(/적게 먹는다\./,'적게 먹는 게 좋아요.').replace(/익혀 먹는다\./,'익혀 먹는 게 좋아요.').replace(/피한다\./,'피하는 게 좋아요.').replace(/한다\.$/,'해요.').replace(/다\.$/,'다고 해요.');}
const OVR={"쌀(멥쌀)":{"dongui":"위의 기운을 고르게 하고 살을 붙이며 속을 데운다고 적혀 있어요.","bencao":"기운을 더한다고 하며, 마른 밥만 늘 먹으면 속에 열이 차 입이 마른다고 덧붙여요."},"팥":{"dongui":"몸의 부기를 빼 준다고 적혀 있어요.","bencao":"오래 먹으면 몸이 마르고 여윈다고 해요.","caution":"오래 많이 먹지 않는 게 좋아요."},"녹두":{"dongui":"열로 인한 답답함을 풀어 준다고 적혀 있어요.","bencao":"삶아 먹으면 부기를 빼고 열을 누른다고 해요.","caution":"몸이 찬 사람은 많이 먹지 않는 게 좋아요."},"마늘":{"dongui":"찬 습기로 쑤시는 것을 없앤다고 적혀 있어요.","bencao":"","caution":"오래 먹으면 간과 눈을 상한다고 해요."},"미역":{"dongui":"열로 인한 답답함을 내리고 소변을 잘 나가게 한다고 적혀 있어요.","caution":"몸이 찬 사람은 많이 먹지 않는 게 좋아요."},"다시마":{"dongui":"몸의 물길을 잘 통하게 한다고 적혀 있어요.","caution":"바닷물의 짠맛을 씻어 내고 먹는다고 해요."},"유자":{"dongui":"위 속의 나쁜 기운을 없애고 술기운을 푼다고 적혀 있어요.","bencao":"음식을 삭이고 술기운을 푼다고 해요."},"잣":{"dongui":"어지럼을 덜어 준다고 적혀 있어요."},"조기":{"dongui":"소화가 안 되고 배가 불러오는 것을 다스린다고 적혀 있어요."},"미꾸라지":{"dongui":"속을 보한다고 적혀 있어요."},"닭고기":{"dongui":"기력을 보한다고 적혀 있고, 허약한 몸을 보하는 데 가장 요긴하다고 해요.","caution":""},"달걀":{"dongui":"마음을 안정시키고 목을 틔운다고 적혀 있어요."},"오미자":{"dongui":"허약을 보하고 눈을 밝게 하며 신장을 데운다고 적혀 있어요."},"국화차":{"dongui":"위와 장을 편안히 하고 어지럼을 덜며 눈을 맑게 한다고 적혀 있어요.","caution":""},"더덕":{"dongui":"속을 보하고 폐의 기운을 돕는다고 적혀 있어요."},"도라지":{"dongui":"목과 가슴이 답답할 때 쓴다고 적혀 있어요."},"부추":{"caution":""},"녹차":{"caution":"따뜻하게 마시는 게 좋고, 오래 마시면 몸이 마른다고 해요."}};
const out=[];const drop=[];
d.items.forEach(x=>{
  const name=x.name.replace(/\(.*?\)/g,'').trim()||x.name;
  const o=OVR[x.name]||{};const dg='dongui' in o?o.dongui:clean(x.dongui),bc='bencao' in o?o.bencao:clean(x.bencao);
  if(!dg&&!bc){drop.push(x.name);return;}
  const el=T2E[(x.taste||[])[0]]||null;
  out.push({name,full:x.name,hanja:x.hanja||'',cat:CAT[x.category]||x.category,nature:x.nature,taste:x.taste||[],el,dongui:dg,bencao:bc,caution:'caution' in o?o.caution:caution(x.caution),season:x.season||'',confidence:x.confidence,contested:CONTEST.some(c=>x.name.indexOf(c)===0)||undefined,src:(x.source||[]).map(s=>s.split(' — ')[0])});
});
const S=d.seasons,seasons={};['봄','여름','가을','겨울'].forEach(k=>{const v=S[k];seasons[k]={text:(v.sleep.replace(/\(.*?\)/,'').replace(/다\.$/,'고').replace(/일어난고$/,'일어나고'))+', '+v.mood.split(';')[0].replace(/다\.?$/,'라').replace(/둔라$/,'두라').replace(/한라$/,'하라').replace(/거둔라$/,'거두라')+'고 했어요.'};});
const body='/* 동의보감·본초강목 식재료 자료(2026-12-13 조사·자동 변환). 원본: 조사표 herbal-foods.json, 변환: build-herbal-data.cjs.\n * 고객 화면용으로 어려운 말은 쉬운 말로 바꾸고, 병 이름이 든 문장은 뺐다. 성질(nature)은 동의보감 값. contested=옛 책끼리 성질이 엇갈려 몸 온도 고르기에서 뺀 음식.\n * el=맛으로 본 오행(소문 五入: 신맛→간·목, 쓴맛→심·화, 단맛→비·토, 매운맛→폐·금, 짠맛→신·수). 귀경(장부) 칸은 원문 확인이 안 돼 쓰지 않는다. */\n(function(root){var D={foods:'+JSON.stringify(out)+',seasons:'+JSON.stringify(seasons)+'};var R=root.ReportV2=root.ReportV2||{};R.HerbalFoodsData=D;if(typeof module!==\'undefined\'&&module.exports)module.exports=D;})(typeof window!==\'undefined\'?window:globalThis);\n';
fs.writeFileSync(process.argv[2]+'/report/v2/herbal-foods-data.js',body);
console.log('foods',out.length,'drop',drop.length,drop.join(','));console.log(JSON.stringify(seasons,null,1));
