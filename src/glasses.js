// 절차적 3D 안경 모델 3종 (라운드 / 스퀘어 / 에비에이터).
// 외부 .glb 없이 Three.js geometry로 구성. 모델 좌표계:
//   - 두 렌즈 중심은 x = ±0.55 (정면 +z 방향을 본다)
//   - 다리(temple)는 -z 로 뻗는다
// 렌더러는 MODEL_REF_WIDTH 기준으로 스케일한다.

import * as THREE from "three";

// 좌우 렌즈 바깥 끝 사이의 기준 폭 (스케일 기준).
export const MODEL_REF_WIDTH = 2.1;

const LENS_CENTER_X = 0.55;
const FRAME_DEPTH = 0.07;

/** 외곽 타원 - 내부 타원(구멍) = 림(rim) Shape */
function rimShape(rx, ry, thickness) {
  const shape = new THREE.Shape();
  shape.absellipse(0, 0, rx, ry, 0, Math.PI * 2, false, 0);
  const hole = new THREE.Path();
  hole.absellipse(0, 0, rx - thickness, ry - thickness, 0, Math.PI * 2, true, 0);
  shape.holes.push(hole);
  return shape;
}

/** 둥근 사각 외곽 - 내부 = 사각 림 Shape */
function roundedRectRim(w, h, r, thickness) {
  const outer = roundedRectPath(w, h, r);
  const shape = new THREE.Shape(outer.getPoints(40));
  const innerPts = roundedRectPath(w - thickness * 2, h - thickness * 2, Math.max(0.01, r - thickness)).getPoints(40);
  const hole = new THREE.Path(innerPts.reverse());
  shape.holes.push(hole);
  return shape;
}

function roundedRectPath(w, h, r) {
  const x = -w / 2;
  const y = -h / 2;
  const p = new THREE.Path();
  p.moveTo(x + r, y);
  p.lineTo(x + w - r, y);
  p.quadraticCurveTo(x + w, y, x + w, y + r);
  p.lineTo(x + w, y + h - r);
  p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  p.lineTo(x + r, y + h);
  p.quadraticCurveTo(x, y + h, x, y + h - r);
  p.lineTo(x, y + r);
  p.quadraticCurveTo(x, y, x + r, y);
  return p;
}

function extrude(shape) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: FRAME_DEPTH,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
    steps: 1,
  });
  geo.center();
  return geo;
}

const STYLES = {
  round: {
    color: 0x1a1a1a,
    metalness: 0.2,
    roughness: 0.5,
    lens: () => rimShape(0.5, 0.42, 0.09),
  },
  square: {
    color: 0x5a3a22,
    metalness: 0.15,
    roughness: 0.55,
    lens: () => roundedRectRim(1.0, 0.78, 0.16, 0.09),
  },
  aviator: {
    color: 0xc9a227,
    metalness: 0.85,
    roughness: 0.25,
    lens: () => roundedRectRim(1.05, 0.82, 0.34, 0.07),
  },
};

/**
 * 안경 Group 생성.
 * @param {"round"|"square"|"aviator"} style
 * @returns {THREE.Group}
 */
export function createGlasses(style = "round") {
  const spec = STYLES[style] || STYLES.round;
  const mat = new THREE.MeshStandardMaterial({
    color: spec.color,
    metalness: spec.metalness,
    roughness: spec.roughness,
  });

  const group = new THREE.Group();
  const lensGeo = extrude(spec.lens());

  // 좌우 렌즈
  for (const sx of [-1, 1]) {
    const lens = new THREE.Mesh(lensGeo, mat);
    lens.position.x = sx * LENS_CENTER_X;
    group.add(lens);
  }

  // 브릿지
  const bridge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, LENS_CENTER_X * 0.9, 12),
    mat,
  );
  bridge.rotation.z = Math.PI / 2;
  bridge.position.y = 0.12;
  group.add(bridge);

  // 다리(temples): 바깥쪽에서 -z 로
  const templeLen = 1.1;
  for (const sx of [-1, 1]) {
    const temple = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.06, templeLen),
      mat,
    );
    temple.position.set(sx * (LENS_CENTER_X + 0.45), 0.14, -templeLen / 2 + 0.05);
    group.add(temple);
  }

  return group;
}

export const GLASSES_STYLES = Object.keys(STYLES);
