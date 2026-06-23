// Three.js 렌더러: orthographic 카메라가 영상 평면을 덮고, pose 를 안경 그룹에
// 적용해 투명 캔버스에 그린다. GLTFLoader 포함(.glb 교체용).

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MODEL_REF_WIDTH } from "./glasses.js";

// 측정된 눈 바깥-거리 대비 안경 폭 배율 (안경이 눈보다 약간 넓게).
const FIT_WIDTH = 1.3;

export function createRenderer(canvasEl) {
  const renderer = new THREE.WebGLRenderer({
    canvas: canvasEl,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();

  // orthographic: top=1, bottom=-1, left/right=±aspect
  let aspect = 1;
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.set(0, 0, 5);
  camera.lookAt(0, 0, 0);
  scene.add(camera);

  // 조명
  scene.add(new THREE.AmbientLight(0xffffff, 0.75));
  const key = new THREE.DirectionalLight(0xffffff, 1.1);
  key.position.set(1, 1.5, 2);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x88aaff, 0.4);
  fill.position.set(-1.5, -0.5, 1);
  scene.add(fill);

  let glasses = null;
  let visible = false;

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

  function setGlasses(group) {
    if (glasses) scene.remove(glasses);
    glasses = group;
    glasses.visible = visible;
    scene.add(glasses);
  }

  /** 비동기 .glb 로드 후 안경 교체 (선택 기능) */
  function loadGlasses(url) {
    const loader = new GLTFLoader();
    return new Promise((resolve, reject) => {
      loader.load(
        url,
        (gltf) => {
          setGlasses(gltf.scene);
          resolve(gltf.scene);
        },
        undefined,
        reject,
      );
    });
  }

  /** pose 적용 + 렌더. pose=null 이면 안경 숨김. */
  function update(pose) {
    if (!glasses) return;
    if (!pose) {
      visible = false;
      glasses.visible = false;
      renderer.render(scene, camera);
      return;
    }
    visible = true;
    glasses.visible = true;

    const s = (pose.eyeDist * FIT_WIDTH) / MODEL_REF_WIDTH;
    glasses.scale.setScalar(s);
    glasses.position.set(pose.position.x, pose.position.y, 0);
    glasses.rotation.set(pose.pitch, pose.yaw, pose.roll);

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
