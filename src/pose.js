// 얼굴 랜드마크 → 안경 transform 계산 (순수 함수, 렌더러/카메라 비의존).
//
// 입력 랜드마크는 MediaPipe FaceMesh 정규화 좌표(x,y ∈ [0,1], 원점 좌상단).
// 출력 position/eyeDist 는 orthographic world 좌표(top=1,bottom=-1,
// left=-aspect,right=+aspect, y는 위가 +). 렌더러가 그대로 적용한다.
//
// 핵심: 화면은 영상을 object-fit:cover 로 잘라 보여주므로, 좌표 매핑도
// 동일한 cover 크롭/오프셋을 반영해야 안경이 어긋나지 않는다(특히 고개 회전 시).
// view = { vw, vh, cw, ch } — 영상 원본 크기 vw×vh, 표시 영역 cw×ch.

// --- 랜드마크 인덱스 ---
export const LM = {
  eyeOuterL: 33, // 왼눈 바깥
  eyeOuterR: 263, // 오른눈 바깥
  noseTip: 1,
  noseBridge: 168,
};

// --- 튜닝 상수 (안경 정렬 보정) ---
export const TUNE = {
  yawGain: 0.85, // 좌우 회전 민감도 (낮을수록 덜 꺾임)
  pitchBase: 0.62, // 정면일 때 코끝/눈선 수직 비율 기준
  pitchGain: 1.0, // 상하 회전 민감도
  yawMax: 0.6, // yaw 최대 라디안(과회전 방지)
  pitchMax: 0.5, // pitch 최대 라디안
  bridgeBias: 0.5, // 0=눈중점, 1=콧대점 쪽으로 수직 앵커 이동
};

function clamp(v, lim) {
  return Math.max(-lim, Math.min(lim, v));
}

/**
 * 정규화 landmark → ortho world 좌표 (object-fit:cover 보정 포함).
 * @param {{x:number,y:number}} lm
 * @param {{vw:number,vh:number,cw:number,ch:number}} v
 */
function toWorld(lm, v) {
  const aspect = v.cw / v.ch;
  const scale = Math.max(v.cw / v.vw, v.ch / v.vh); // cover 배율
  const dispW = v.vw * scale;
  const dispH = v.vh * scale;
  // 표시 영역(cw×ch) 안에서의 화면 픽셀 위치
  const screenX = (v.cw - dispW) / 2 + lm.x * dispW;
  const screenY = (v.ch - dispH) / 2 + lm.y * dispH;
  // 0..1 정규화 → ortho 좌표
  const ndcX = screenX / v.cw;
  const ndcY = screenY / v.ch;
  return {
    x: (ndcX - 0.5) * 2 * aspect,
    y: (0.5 - ndcY) * 2,
  };
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * @param {Array<{x:number,y:number,z:number}>} landmarks
 * @param {{vw:number,vh:number,cw:number,ch:number}} view 영상/표시 크기
 * @returns {{position:{x:number,y:number}, eyeDist:number,
 *            roll:number, yaw:number, pitch:number}}
 */
export function estimatePose(landmarks, view) {
  const L = toWorld(landmarks[LM.eyeOuterL], view);
  const R = toWorld(landmarks[LM.eyeOuterR], view);
  const bridge = toWorld(landmarks[LM.noseBridge], view);
  const eyeMid = { x: (L.x + R.x) / 2, y: (L.y + R.y) / 2 };

  // 수직 앵커: 눈 중점과 콧대점 사이 보간
  const position = {
    x: eyeMid.x * (1 - TUNE.bridgeBias) + bridge.x * TUNE.bridgeBias,
    y: eyeMid.y * (1 - TUNE.bridgeBias) + bridge.y * TUNE.bridgeBias,
  };

  const eyeDist = dist(L, R);

  // roll: 두 눈 벡터 기울기
  const roll = Math.atan2(R.y - L.y, R.x - L.x);

  // yaw: 코끝이 좌우 눈 사이에서 얼마나 치우쳤는지 (정규화 image x 사용)
  const nx = landmarks[LM.noseTip].x;
  const lx = landmarks[LM.eyeOuterL].x;
  const rx = landmarks[LM.eyeOuterR].x;
  const leftSpan = nx - lx;
  const rightSpan = rx - nx;
  const yawRatio = (leftSpan - rightSpan) / (leftSpan + rightSpan || 1);
  const yaw = clamp(yawRatio * TUNE.yawGain, TUNE.yawMax);

  // pitch: 코끝의 눈선 대비 수직 위치 비율
  const noseTip = toWorld(landmarks[LM.noseTip], view);
  const vRatio = (eyeMid.y - noseTip.y) / (eyeDist || 1);
  const pitch = clamp((vRatio - TUNE.pitchBase) * TUNE.pitchGain, TUNE.pitchMax);

  return { position, eyeDist, roll, yaw, pitch };
}
