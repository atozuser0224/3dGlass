# 3D Glass Fit — 설계 문서

날짜: 2026-06-23

## 개요

웹캠으로 사용자의 얼굴을 실시간 추적하여, 3D 안경 모델을 얼굴 위에
거울처럼 씌워 보여주는 가상 안경 피팅(try-on) 웹앱.

## 범위 (MVP)

- **포함**: 실시간 웹캠 try-on, 얼굴 추적, 3D 안경 정렬, 안경 모델 전환(3종)
- **제외(YAGNI)**: 스크린샷 저장, 색상 변경, 수동 핏 슬라이더, 사진 업로드,
  서버/계정, 커머스/추천

## 기술 스택

- **Vite + Vanilla JS** — 빌드/개발 서버
- **MediaPipe FaceMesh** (CDN script) — 웹캠 프레임 → 얼굴 랜드마크 468점
- **Three.js** (ESM importmap/CDN) — 3D 안경 렌더, GLTFLoader 포함
- 서버 없음. 정적 호스팅 가능. (웹캠은 localhost/https 필요)

## 아키텍처

```
브라우저
 ├─ <video>           웹캠 영상 (배경, 좌우 반전/셀피)
 └─ <canvas> (three)  투명 오버레이, 3D 안경 (전경)

루프(매 프레임):
 video → FaceMesh → landmarks → poseEstimate → glasses transform → render
```

## 컴포넌트 분리

각 모듈은 단일 책임, 명시적 인터페이스.

- **`src/camera.js`** — 웹캠 getUserMedia, `<video>` 시작/정지.
  - `startCamera(videoEl) -> Promise<void>`
- **`src/faceTracking.js`** — MediaPipe FaceMesh 래핑.
  - `createTracker(videoEl, onResults)` — 프레임마다 landmarks 콜백.
- **`src/pose.js`** — 랜드마크 → 안경 transform 계산 (순수 함수, 테스트 가능).
  - `estimatePose(landmarks, aspect) -> { position, scale, roll, yaw, pitch }`
- **`src/glasses.js`** — Three.js 절차적 안경 모델 3종 생성 + 전환.
  - `createGlasses(style) -> THREE.Group`, 모델 기준 눈 간격 상수 노출.
  - 라운드 / 스퀘어 / 에비에이터.
- **`src/renderer.js`** — Three.js scene/camera(orthographic)/canvas, pose 적용, 렌더.
  - `createRenderer(canvasEl)`, `update(pose)`, `setGlasses(group)`.
- **`src/main.js`** — 모듈 연결, UI(모델 전환 버튼), 루프 오케스트레이션.
- **`index.html`, `styles.css`** — 레이아웃, 로딩/에러 표시.

## 정렬(pose) 로직

랜드마크 인덱스: 왼눈 바깥 33, 오른눈 바깥 263, 콧대 168, 코끝 1.

- **position**: 두 눈 바깥점 중점(콧대 168 보정) → ortho 좌표 매핑.
- **scale**: 두 눈 바깥점 거리 / 모델 기준 눈 간격.
- **roll**: 두 눈 벡터의 atan2 각.
- **yaw**: 코끝(1)의 좌우 치우침(왼눈~코 vs 오른눈~코 비율)로 추정.
- **pitch**: 코끝의 눈선 대비 수직 위치로 추정.

근사식이라 상수 튜닝 필요(안경 떠보임/어긋남). 초기 보정 상수는 코드 상단 상수로 노출.

좌표: orthographic 카메라가 비디오 평면을 덮음. 정규화 landmark(0..1) →
ortho 좌표로 매핑, 셀피 미러를 위해 x 반전.

## 데이터 흐름

1. 카메라 시작 → video 재생
2. FaceMesh가 매 프레임 landmarks 방출
3. `estimatePose`로 transform 산출
4. renderer가 안경 group에 적용 후 영상 위에 렌더
5. 버튼으로 `setGlasses(다른 스타일)` 전환

## 에러 처리

- 웹캠 권한 거부 → 안내 메시지 오버레이.
- 얼굴 미검출 → 안경 숨김 + "얼굴을 화면에 맞춰주세요" 힌트.
- FaceMesh/CDN 로드 실패 → 에러 메시지.

## 테스트

- `pose.js` 순수 함수: 합성 랜드마크 입력으로 position/scale/roll 단위 테스트.
- 통합: 수동 확인(웹캠 필요) — 정면/좌우 회전 시 안경 추종.

## 실행

- `npm install` → `npm run dev` → localhost 접속, 웹캠 허용.
