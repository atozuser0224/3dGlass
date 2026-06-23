import { describe, it, expect } from "vitest";
import { estimatePose, LM } from "./pose.js";

// 468개 기본 랜드마크 생성 후 필요한 인덱스만 세팅하는 헬퍼.
function makeFace({ L, R, bridge, nose }) {
  const lm = Array.from({ length: 468 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
  lm[LM.eyeOuterL] = { ...L, z: 0 };
  lm[LM.eyeOuterR] = { ...R, z: 0 };
  lm[LM.noseBridge] = { ...bridge, z: 0 };
  lm[LM.noseTip] = { ...nose, z: 0 };
  return lm;
}

const FRONTAL = {
  L: { x: 0.3, y: 0.5 },
  R: { x: 0.7, y: 0.5 },
  bridge: { x: 0.5, y: 0.52 },
  nose: { x: 0.5, y: 0.62 },
};

describe("estimatePose", () => {
  it("정면 대칭 얼굴은 yaw/roll/position.x ≈ 0", () => {
    const p = estimatePose(makeFace(FRONTAL), 1);
    expect(p.position.x).toBeCloseTo(0, 5);
    expect(p.roll).toBeCloseTo(0, 5);
    expect(p.yaw).toBeCloseTo(0, 5);
  });

  it("눈 바깥-거리(world)를 eyeDist 로 반환", () => {
    const p = estimatePose(makeFace(FRONTAL), 1);
    // L=(-0.4,0), R=(0.4,0) → 0.8
    expect(p.eyeDist).toBeCloseTo(0.8, 5);
  });

  it("코끝이 오른쪽으로 치우치면 yaw > 0", () => {
    const turned = { ...FRONTAL, nose: { x: 0.6, y: 0.62 } };
    const p = estimatePose(makeFace(turned), 1);
    expect(p.yaw).toBeGreaterThan(0);
  });

  it("오른눈이 아래로 내려가면 roll 부호가 반영된다", () => {
    const tilted = {
      ...FRONTAL,
      L: { x: 0.3, y: 0.45 },
      R: { x: 0.7, y: 0.55 },
    };
    const p = estimatePose(makeFace(tilted), 1);
    // world y는 위가 +: R이 더 아래(작은 world y) → R.y-L.y < 0 → roll < 0
    expect(p.roll).toBeLessThan(0);
  });

  it("aspect 비율이 position.x 스케일에 반영된다", () => {
    const wide = estimatePose(makeFace({ ...FRONTAL, nose: { x: 0.6, y: 0.62 } }), 2);
    const narrow = estimatePose(makeFace({ ...FRONTAL, nose: { x: 0.6, y: 0.62 } }), 1);
    // yaw 는 image 좌표 기반이라 aspect 와 무관 → 동일
    expect(wide.yaw).toBeCloseTo(narrow.yaw, 5);
    // eyeDist 는 world 기반이라 aspect 배만큼 커짐
    expect(wide.eyeDist).toBeCloseTo(narrow.eyeDist * 2, 5);
  });
});
