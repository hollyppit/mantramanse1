import {entries as pilot} from './content.mjs';
import {entries as s01} from './self-01.mjs';
import {entries as s02} from './self-02.mjs';
import {entries as s03} from './self-03.mjs';
import {entries as s04} from './self-04.mjs';
import {entries as s05} from './self-05.mjs';
import {entries as s06} from './self-06.mjs';
import {entries as s07} from './self-07.mjs';
import {entries as s08} from './self-08.mjs';
import {entries as s09} from './self-09.mjs';
import {entries as s10} from './self-10.mjs';
import {entries as s11} from './self-11.mjs';
import {entries as s12} from './self-12.mjs';
import {entries as s13} from './self-13.mjs';
import {entries as s14} from './self-14.mjs';
import {entries as s15} from './self-15.mjs';
import {entries as s16} from './self-16.mjs';
import {entries as s17} from './self-17.mjs';
import {entries as s18} from './self-18.mjs';
import {entries as s19} from './self-19.mjs';
import {entries as s20} from './self-20.mjs';
import {entries as s21} from './self-21.mjs';
import {entries as s22} from './self-22.mjs';
import {entries as w0104,WEALTH_NOTE} from './wealth-01-04.mjs';
import {entries as w0508} from './wealth-05-08.mjs';
import {entries as w0912} from './wealth-09-12.mjs';
import {applyWealthConflicts} from './wealth-conflicts.mjs';
import {entries as c0104,CAREER_NOTE} from './career-01-04.mjs';
import {entries as c0508} from './career-05-08.mjs';
import {entries as c0912} from './career-09-12.mjs';
import {applyCareerConflicts} from './career-conflicts.mjs';
import {entries as l0104,LOVE_NOTE} from './love-01-04.mjs';
import {entries as l0508} from './love-05-08.mjs';
import {entries as l0912} from './love-09-12.mjs';
import {applyLoveConflicts} from './love-conflicts.mjs';
import {entries as rm0104,REMEDY_NOTE} from './remedy-01-04.mjs';
import {entries as rm0508} from './remedy-05-08.mjs';
import {applyLowVariants} from './self-variants.mjs';
import {applyAppOverrides} from './app-overrides.mjs';
import {entries as cr0104,CREATIVE_NOTE} from './creative-01-04.mjs';
import {entries as cr0508} from './creative-05-08.mjs';
import {entries as h0104,SAFETY as HEALTH_SAFETY} from './health-01-04.mjs';
import {entries as h0506} from './health-05-08.mjs';
import {entries as h0708} from './health-07-08.mjs';
import {entries as h0910} from './health-09-10.mjs';
import {entries as ovA} from './overview-a.mjs';
import {entries as deepPlus} from './deep-plus.mjs';
import {entries as ovB} from './overview-b.mjs';
import {entries as ovC} from './overview-c.mjs';
import {applyEnrich} from './enrich-20261102.mjs';
import {applyPolish} from './polish-20261107.mjs';
import {applyConcrete} from './concrete-20261107.mjs';
import {applyConsistency,checkConsistencyUsed} from './consistency-20261124.mjs';
import {applyLongSplit,checkLongSplitUsed} from './longsplit-20261124.mjs';   // 긴 근거 문장 두 문장으로 나누기(2026-11-24)
import {applyNatural,checkNaturalUsed} from './natural-20261205.mjs';   // 화면 글 자연스러움·반복 전수 정리(2026-12-05)
import {applyNatural2,checkNatural2Used} from './natural2-20261206.mjs';   // 한 문안 안 거의 같은 말(후킹↔장면↔위험) 정리(2026-12-06)
import {applyFactbomb,checkFactbombUsed} from './factbomb-20261209.mjs';   // 팩폭 문안 층(2026-12-09, docs/FACTBOMB_STYLE_2026-12-09.md)
import {applyFlow,checkFlowUsed} from './flow-20261219.mjs';   // 이어 읽히는 문안 층(2026-12-19)
import {applySoft} from './soft-20261220.mjs';   // 지난 일을 넘겨짚는 말투 낮추기(2026-12-20)
import {applyScene,checkSceneUsed} from './scene-20261222.mjs';   // 재물·커리어·인연·건강 장면 말투(2026-12-22)
import {applyEasy,checkEasyUsed} from './easy-20261219.mjs';   // 쉽게 읽히는 문안 층(2026-12-19)
export const bundles={overview:[...ovA,...ovB,...ovC],deepplus:deepPlus,pilot,self:applyLowVariants([...s01,...s02,...s03,...s04,...s05,...s06]),self2:applyLowVariants([...s07,...s08,...s09,...s10,...s11,...s12]),self3:[...s13,...s14,...s15,...s16,...s17],self4:[...s18,...s19,...s20,...s21,...s22],remedy:[...rm0104,...rm0508].map(e=>({...e,notice:REMEDY_NOTE})),creative:[...cr0104,...cr0508].map(e=>({...e,notice:CREATIVE_NOTE})),health:[...h0104,...h0506,...h0708,...h0910].map(e=>({...e,notice:e.notice||HEALTH_SAFETY})),love:applyLoveConflicts([...l0104,...l0508,...l0912]).map(e=>({...e,notice:e.notice||LOVE_NOTE})),career:applyCareerConflicts([...c0104,...c0508,...c0912]).map(e=>({...e,notice:e.notice||CAREER_NOTE})),wealth:applyWealthConflicts([...w0104,...w0508,...w0912]).map(e=>({...e,notice:e.notice||WEALTH_NOTE}))};
// 장 사이에 똑같이 들어 있던 상황별 적용 문장을 뒤 장에서 다시 쓴 것으로 바꾼다(app-overrides.mjs).
for(const k of Object.keys(bundles))bundles[k]=applyScene(applySoft(applyFlow(applyEasy(applyFactbomb(applyNatural2(applyNatural(applyLongSplit(applyConsistency(applyPolish(applyConcrete(applyEnrich(applyAppOverrides(bundles[k])))))))))))));   // consistency: 사람 검토로 찾은 모순·반복 문장 정리(2026-11-24)
checkConsistencyUsed();checkLongSplitUsed();checkNaturalUsed();checkNatural2Used();checkFactbombUsed();checkEasyUsed();checkFlowUsed();checkSceneUsed();   // concrete: 추상 문장을 생활 장면으로, polish: 내부 설명 문장을 사용자 말로(2026-11-07)
export const allEntries=Object.values(bundles).flat();
