// MediaPipe FaceMesh 래핑 — video 프레임마다 얼굴 랜드마크를 콜백으로 전달.
// FaceMesh 전역은 index.html의 CDN <script>로 로드된다.

/**
 * FaceMesh 트래커를 만들고 프레임 펌프를 시작한다.
 * @param {HTMLVideoElement} videoEl
 * @param {(landmarks: Array<{x:number,y:number,z:number}>|null) => void} onResults
 *        얼굴 미검출 시 null 전달.
 * @returns {Promise<{stop: () => void}>}
 */
export async function createTracker(videoEl, onResults) {
  if (typeof FaceMesh === "undefined") {
    throw new Error("FaceMesh 로드 실패 (네트워크/CDN 확인).");
  }

  const faceMesh = new FaceMesh({
    locateFile: (file) =>
      `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4.1633559619/${file}`,
  });

  faceMesh.setOptions({
    maxNumFaces: 1,
    refineLandmarks: true,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });

  faceMesh.onResults((results) => {
    const faces = results.multiFaceLandmarks;
    if (faces && faces.length > 0) {
      onResults(faces[0]);
    } else {
      onResults(null);
    }
  });

  let running = true;

  // requestAnimationFrame 기반 펌프 (camera_utils 의존 제거).
  async function pump() {
    if (!running) return;
    if (videoEl.readyState >= 2) {
      await faceMesh.send({ image: videoEl });
    }
    requestAnimationFrame(pump);
  }
  pump();

  return {
    stop() {
      running = false;
    },
  };
}
