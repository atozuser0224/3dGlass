# 3D Glass Fit

실시간 가상 안경 피팅 웹앱. **Jeeliz Glasses VTO Widget**(자체 신경망 얼굴추적 +
클라우드 안경 모델) 기반 — 카메라 앞에서 거울처럼 안경을 써본다.

## 실행

```bash
npm install
npm run dev
```

`https://localhost:5173` 접속 → 카메라 허용.

## 폰에서 (같은 와이파이)

1. PC·폰 같은 와이파이.
2. `npm run dev` → 터미널 `Network` 주소 (예: `https://192.168.x.x:5173`).
3. 폰 브라우저 입력 → self-signed 인증서 경고 **고급 → 계속**.
4. 카메라 허용 → 전면 카메라로 try-on.

> 모바일 카메라는 HTTPS 필수라 self-signed 인증서를 씀. 로컬 자동테스트는
> `NO_SSL=1 npm run dev` 로 http.

## 배포

GitHub Actions → GitHub Pages 자동 배포 (`main` 푸시 시).
라이브: https://atozuser0224.github.io/3dGlass/

## 안경 모델 전환

하단 버튼(에비에이터/웨이페어러/라운드/클럽마스터). 각 버튼 `data-sku`가
Jeeliz GlassesDB SKU. 다른 모델은 `index.html` 버튼에 SKU 추가
(목록: jeeliz/jeelizGlassesVTOWidget 의 `glassesSKU.csv`).

## 크레딧 / 라이선스

- 트래킹·렌더 엔진: **Jeeliz Glasses VTO Widget**
  (https://github.com/jeeliz/jeelizGlassesVTOWidget), `public/vendor/`에 vendoring.
  안경 3D 모델·신경망은 Jeeliz 클라우드(GlassesDB)에서 런타임 로드.
  상업적 사용 시 Jeeliz 라이선스 확인 필요.

## 기술 스택

Vite · Jeeliz VTO Widget (WebGL + neural face tracking)
