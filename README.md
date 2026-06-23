# 3D Glass Fit

웹캠으로 얼굴을 실시간 추적해 3D 안경을 거울처럼 씌워보는 가상 안경 피팅 웹앱.

## 실행

```bash
npm install
npm run dev
```

브라우저에서 `https://localhost:5173` 접속 → 카메라 권한 허용.

## 폰에서 실행 (같은 와이파이)

1. PC와 폰을 **같은 와이파이**에 연결.
2. `npm run dev` 실행 → 터미널의 `Network` 줄에 뜬 주소 확인
   (예: `https://192.168.x.x:5173`).
3. 폰 브라우저에 그 주소 입력.
4. self-signed 인증서 경고 → **고급 → 계속/방문** 탭.
5. 카메라 권한 허용 → 전면 카메라로 try-on.

> 모바일 카메라는 HTTPS에서만 동작하므로 self-signed 인증서를 씁니다.
> 경고는 한 번만 수락하면 됩니다. 외부망/공유 링크가 필요하면
> `cloudflared tunnel --url https://localhost:5173` 같은 터널을 쓰세요.

PC 웹캠은 `localhost` 또는 `https`에서만 동작.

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

## 안경 모델 / 크레딧

- **실물 선글라스(기본)**: `SunglassesKhronos` — Eric Chadwick / Khronos Group,
  [glTF-Sample-Assets](https://github.com/KhronosGroup/glTF-Sample-Assets),
  라이선스 **CC BY 4.0**. (`public/models/sunglasses.glb`)
- **라운드/스퀘어/에비에이터**: Three.js 절차적 모델.
- 다른 `.glb`를 `public/models/`에 넣고 버튼에 `data-glb="models/이름.glb"` 추가하면 바로 사용.

## 회전(꺾임) 튜닝

과회전/떨림은 `src/pose.js`의 `TUNE`(yawGain/pitchGain/yawMax/pitchMax),
`src/renderer.js`의 `SMOOTH`(프레임 보간) 조정.

## 기술 스택

Vite · Vanilla JS · Three.js (GLTFLoader) · MediaPipe FaceMesh

> dev: 기본 HTTPS(폰/LAN). 로컬 자동테스트는 `NO_SSL=1 npm run dev` 로 http.
