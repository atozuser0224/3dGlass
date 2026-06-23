// 오케스트레이션: 카메라 → 얼굴추적 → pose → 렌더, + 안경 전환 UI.

import { startCamera } from "./camera.js";
import { createTracker } from "./faceTracking.js";
import { estimatePose } from "./pose.js";
import { createGlasses } from "./glasses.js";
import { createRenderer } from "./renderer.js";

const videoEl = document.getElementById("cam");
const canvasEl = document.getElementById("overlay");
const statusEl = document.getElementById("status");
const controlsEl = document.getElementById("controls");

function setStatus(msg) {
  if (msg == null) {
    statusEl.hidden = true;
  } else {
    statusEl.hidden = false;
    statusEl.textContent = msg;
  }
}

// base 경로(/3dGlass/) 고려한 에셋 URL
const asset = (p) => import.meta.env.BASE_URL + p;

async function main() {
  const renderer = createRenderer(canvasEl);
  // 기본: 실물 .glb 선글라스
  renderer.loadGlasses(asset("models/sunglasses.glb")).catch(() => {
    renderer.setGlasses(createGlasses("round")); // 로드 실패 시 폴백
  });

  // 안경 전환 버튼 (data-glb=실물 모델 / data-style=절차적 모델)
  controlsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn.dataset.glb) {
      renderer.loadGlasses(asset(btn.dataset.glb));
    } else if (btn.dataset.style) {
      renderer.setGlasses(createGlasses(btn.dataset.style));
    } else {
      return;
    }
    controlsEl
      .querySelectorAll("button")
      .forEach((b) => b.classList.toggle("active", b === btn));
  });

  try {
    setStatus("카메라 권한을 허용해 주세요…");
    await startCamera(videoEl);
  } catch (err) {
    setStatus("카메라를 사용할 수 없습니다: " + err.message);
    return;
  }

  // 캔버스 크기를 영상 표시 크기에 맞춤
  renderer.resize();

  let lastFaceTs = 0;

  try {
    setStatus("얼굴 인식 모델 로딩 중…");
    await createTracker(videoEl, (landmarks) => {
      if (landmarks) {
        lastFaceTs = performance.now();
        const view = {
          vw: videoEl.videoWidth,
          vh: videoEl.videoHeight,
          cw: canvasEl.clientWidth,
          ch: canvasEl.clientHeight,
        };
        const pose = estimatePose(landmarks, view);
        renderer.update(pose);
        setStatus(null);
        controlsEl.hidden = false;
      } else {
        renderer.update(null);
        // 잠깐 놓친 게 아니라 지속적으로 없을 때만 힌트
        if (performance.now() - lastFaceTs > 600) {
          setStatus("얼굴을 화면 중앙에 맞춰주세요");
        }
      }
    });
  } catch (err) {
    setStatus("얼굴 인식 초기화 실패: " + err.message);
  }
}

main();
