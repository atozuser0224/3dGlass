# 3D Glass Fit

웹캠으로 얼굴을 실시간 추적해 3D 안경을 거울처럼 씌워보는 가상 안경 피팅 웹앱.

## 실행

```bash
npm install
npm run dev
```

브라우저에서 `http://localhost:5173` 접속 → 카메라 권한 허용.
(웹캠은 `localhost` 또는 `https`에서만 동작)

## 사용

- 얼굴을 화면 중앙에 맞추면 안경이 자동으로 씌워집니다.
- 고개를 좌우/상하로 돌리면 안경이 따라 기울고 커집니다.
- 하단 버튼으로 안경 스타일 전환: 라운드 / 스퀘어 / 에비에이터.

## 구조

| 파일 | 역할 |
|------|------|
| `src/camera.js` | 웹캠 getUserMedia |
| `src/faceTracking.js` | MediaPipe FaceMesh 래핑 (랜드마크 추출) |
| `src/pose.js` | 랜드마크 → 안경 위치/크기/회전 (순수 함수) |
| `src/glasses.js` | 절차적 3D 안경 모델 3종 |
| `src/renderer.js` | Three.js 렌더 + pose 적용 (GLTFLoader 포함) |
| `src/main.js` | 전체 연결 + UI |

## 테스트

```bash
npm test
```

`pose.js` 정렬 로직 단위 테스트.

## 안경 정렬 튜닝

안경이 뜨거나 어긋나면 `src/pose.js`의 `TUNE` 상수와
`src/renderer.js`의 `FIT_WIDTH`를 조정.

## 실제 .glb 안경 쓰기

`renderer.loadGlasses(url)` 호출로 절차적 모델 대신 `.glb` 로드 가능.

## 기술 스택

Vite · Vanilla JS · Three.js · MediaPipe FaceMesh
