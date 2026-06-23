// Three.js 렌더러: orthographic 카메라가 영상 평면을 덮고, pose 를 안경 그룹에
// 적용해 투명 캔버스에 그린다. .glb 자동 정규화 + 프레임간 스무딩 포함.

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MODEL_REF_WIDTH } from "./glasses.js";

// 측정된 눈 바깥-거리 대비 안경 폭 배율 (안경이 눈보다 약간 넓게).
const FIT_WIDTH = 1.3;
// 프레임간 보간 계수 (0~1, 작을수록 부드럽고 느리게 따라옴).
const SMOOTH = 0.45;
// 로드된 .glb 의 기본 방향 보정 (정면이 카메라(+z)를 보도록). preview 로 튜닝.
const GLB_ROT = { x: 0, y: 0, z: 0 };

export function createRenderer(canvasEl) {
  const renderer = new THREE.WebGLRenderer({
    canvas: canvasEl,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();

  let aspect = 1;
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.set(0, 0, 5);
  camera.lookAt(0, 0, 0);
  scene.add(camera);

  scene.add(new THREE.AmbientLight(0xffffff, 0.85));
  const key = new THREE.DirectionalLight(0xffffff, 1.2);
  key.position.set(1, 1.5, 2);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x88aaff, 0.45);
  fill.position.set(-1.5, -0.5, 1);
  scene.add(fill);

  let glasses = null; // 외부 래퍼 그룹 (pose 적용 대상)
  let visible = false;
  // 스무딩 상태
  let sm = null;

  function resize() {
    const w = canvasEl.clientWidth;
    const h = canvasEl.clientHeight;
    aspect = w / h;
    camera.left = -aspect;
    camera.right = aspect;
    camera.top = 1;
    camera.bottom = -1;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  // 어떤 모델이든 동일한 기준(중심 원점, 폭 = MODEL_REF_WIDTH)으로 정규화하는
  // 외부 래퍼를 만든다. normalize=true 면 bounding box 로 재중심/재스케일.
  function wrap(model, normalize, rotOffset) {
    const outer = new THREE.Group();
    if (normalize) {
      if (rotOffset) {
        model.rotation.set(rotOffset.x, rotOffset.y, rotOffset.z);
      }
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      model.position.sub(center); // 원점으로 이동
      const inner = new THREE.Group();
      inner.add(model);
      const s = MODEL_REF_WIDTH / (size.x || 1); // 폭 기준 스케일
      inner.scale.setScalar(s);
      outer.add(inner);
    } else {
      outer.add(model); // 절차적 모델은 이미 기준 좌표
    }
    return outer;
  }

  function attach(outer) {
    if (glasses) scene.remove(glasses);
    glasses = outer;
    glasses.visible = visible;
    sm = null; // 스무딩 리셋
    scene.add(glasses);
  }

  /** 절차적 모델(THREE.Group, 기준 좌표) 장착 */
  function setGlasses(group) {
    attach(wrap(group, false));
  }

  /** .glb 비동기 로드 + 정규화 후 장착 */
  function loadGlasses(url) {
    const loader = new GLTFLoader();
    return new Promise((resolve, reject) => {
      loader.load(
        url,
        (gltf) => {
          attach(wrap(gltf.scene, true, GLB_ROT));
          resolve();
        },
        undefined,
        reject,
      );
    });
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  /** pose 적용 + 렌더. pose=null 이면 안경 숨김. */
  function update(pose) {
    if (!glasses) return;
    if (!pose) {
      visible = false;
      glasses.visible = false;
      sm = null; // 다음 등장 때 스냅
      renderer.render(scene, camera);
      return;
    }
    visible = true;
    glasses.visible = true;

    const target = {
      x: pose.position.x,
      y: pose.position.y,
      s: (pose.eyeDist * FIT_WIDTH) / MODEL_REF_WIDTH,
      rx: pose.pitch,
      ry: pose.yaw,
      rz: pose.roll,
    };

    if (!sm) {
      sm = { ...target }; // 첫 프레임은 스냅
    } else {
      for (const k of ["x", "y", "s", "rx", "ry", "rz"]) {
        sm[k] = lerp(sm[k], target[k], SMOOTH);
      }
    }

    glasses.scale.setScalar(sm.s);
    glasses.position.set(sm.x, sm.y, 0);
    glasses.rotation.set(sm.rx, sm.ry, sm.rz);

    renderer.render(scene, camera);
  }

  resize();
  window.addEventListener("resize", resize);

  return {
    setGlasses,
    loadGlasses,
    update,
    resize,
    getAspect: () => aspect,
  };
}
