// 웹캠 접근 및 <video> 시작.

/**
 * 웹캠을 켜고 video 엘리먼트에 스트림을 연결한다.
 * @param {HTMLVideoElement} videoEl
 * @returns {Promise<void>} 영상 재생이 시작되면 resolve.
 */
export async function startCamera(videoEl) {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("이 브라우저는 카메라(getUserMedia)를 지원하지 않습니다.");
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
    audio: false,
  });

  videoEl.srcObject = stream;

  await new Promise((resolve) => {
    videoEl.onloadedmetadata = () => resolve();
  });
  await videoEl.play();
}
