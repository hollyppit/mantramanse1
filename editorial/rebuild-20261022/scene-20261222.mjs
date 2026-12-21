// 2026-12-22 '장면 말투' 층. 사용자: "상세풀이도 같은 방식으로 바꿔 줘"(신년운세 월별 문구 1c1e2b56 과 같은 방식).
// 재물·커리어·인연(결혼·가족 포함)·건강 장의 생활 장면(example)과 '이렇게 해 보세요'(advice)를 통째로 바꾼다.
//  example = 누가 무슨 말·제안을 하고 무엇을 하게 되는 장면(대사·눈에 보이는 낱말)
//  advice  = 'A만 보지 말고 B를 확인' 실제 점검 하나 + '다만 ~라는 뜻은 아니에요' 선 긋기 + 결과를 가르는 현실 조건
// 제목·이름표 없이 본문 자체로. 명리 용어·% 없음. 성격·전생·개운·창작 장은 장면이 어색해 그대로 둔다.
// 맨 바깥(applySoft 바깥)에 적용한다. 판정 조건(when)·근거(basis)·안내(notice)·강점·약점·상황별 문장은 건드리지 않는다.
import fs from 'fs';
const DATA = JSON.parse(fs.readFileSync(new URL('./scene-20261222.json', import.meta.url), 'utf8'));
const used = new Set();
export function applyScene(entries) {
  return entries.map(e => {
    const s = DATA[e.id]; if (!s) return e;
    used.add(e.id);
    return { ...e, example: s.example, advice: s.advice };
  });
}
export function checkSceneUsed() {
  const miss = Object.keys(DATA).filter(id => !used.has(id));
  if (miss.length) throw new Error('scene-20261222: 적용 안 된 항목 ' + miss.length + '개: ' + miss.slice(0, 5).join(', '));
}
export const SCENE_IDS = Object.keys(DATA);
