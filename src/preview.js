// .glb 방향/스케일 확인용 디버그 프리뷰.
// URL 쿼리 ?rx=&ry=&rz= (도 단위) 로 회전 보정값을 실험한다.
// 카메라는 +z 에서 원점을 본다(앱과 동일). 정면이 보이면 그 값이 정답.

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const q = new URLSearchParams(location.search);
const deg = (k) => (parseFloat(q.get(k)) || 0) * (Math.PI / 180);
const ROT = { x: deg("rx"), y: deg("ry"), z: deg("rz") };

const canvas = document.getElementById("c");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0, 5);
camera.lookAt(0, 0, 0);

scene.add(new THREE.AmbientLight(0xffffff, 0.9));
const d = new THREE.DirectionalLight(0xffffff, 1.2);
d.position.set(1, 1.5, 2);
scene.add(d);

scene.add(new THREE.AxesHelper(2)); // x빨강 y초록 z파랑

new GLTFLoader().load("/models/sunglasses.glb", (gltf) => {
  const model = gltf.scene;
  model.rotation.set(ROT.x, ROT.y, ROT.z);
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  model.position.sub(center);
  const inner = new THREE.Group();
  inner.add(model);
  inner.scale.setScalar(2.5 / (size.x || 1));
  scene.add(inner);

  // 콘솔에 원본 크기 출력(축 파악용)
  console.log("SIZE", size.x.toFixed(3), size.y.toFixed(3), size.z.toFixed(3));
  renderer.render(scene, camera);
});

function loop() {
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
loop();
