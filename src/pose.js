// 얼굴 랜드마크 → 안경 transform 계산 (순수 함수, 렌더러/카메라 비의존).
//
// 입력 랜드마크는 MediaPipe FaceMesh 정규화 좌표(x,y ∈ [0,1], 원점 좌상단).
// 출력 position/eyeDist 는 orthographic world 좌표(top=1,bottom=-1,
// left=-aspect,right=+aspect, y는 위가 +). 렌더러가 그대로 적용한다.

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

/** 정규화 landmark → ortho world 좌표 */
function toWorld(lm, aspect) {
  return {
    x: (lm.x - 0.5) * 2 * aspect,
    y: (0.5 - lm.y) * 2,
  };
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * @param {Array<{x:number,y:number,z:number}>} landmarks
 * @param {number} aspect  렌더 영역 가로/세로 비
 * @returns {{position:{x:number,y:number}, eyeDist:number,
 *            roll:number, yaw:number, pitch:number}}
 */
export function estimatePose(landmarks, aspect) {
  const L = toWorld(landmarks[LM.eyeOuterL], aspect);
  const R = toWorld(landmarks[LM.eyeOuterR], aspect);
  const bridge = toWorld(landmarks[LM.noseBridge], aspect);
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
  const noseTip = toWorld(landmarks[LM.noseTip], aspect);
  const vRatio = (eyeMid.y - noseTip.y) / (eyeDist || 1);
  const pitch = clamp((vRatio - TUNE.pitchBase) * TUNE.pitchGain, TUNE.pitchMax);

  return { position, eyeDist, roll, yaw, pitch };
}
