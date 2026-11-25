# Implementation Plan — 이미지 기반 SVG 로고 추출 및 Handwriting Animation

## 0. 목표

사용자가 첨부하는 로고/서명 이미지를 기준으로 원본 형태를 최대한 정확하게 재현하는 **실제 벡터 SVG**를 만들고, [bendd.me](https://bendd.me/)처럼 획이 그려졌다가 사라지는 **handwriting/draw-on 애니메이션**을 구현한다.

> **현재 상태:** 참조 이미지는 아직 첨부되지 않았다. 이 문서는 이미지가 들어온 뒤 실행할 구현 계획이다. 실제 SVG 경로, 획 순서, 좌표 및 애니메이션 길이는 원본 이미지 확인 후 결정한다.

### 기본 구현 가정

- 기술 스택: **React / Next.js + TypeScript + CSS** (Tailwind 프로젝트라면 기존 설정 활용)
- 최종 산출물: 최적화된 SVG 원본, 재사용 가능한 React 컴포넌트, 스타일, 검증 결과
- 기본 모션: **4초 `ease-in-out`, `alternate infinite`** (bendd.me와 유사). 필요하면 `once`, `loop`, `hover`로 변경 가능하도록 설계
- 이미지의 색상, 비율, 선 굵기, 연결 형태를 우선 보존하며 원본 스타일을 임의로 재해석하지 않음
- 애니메이션이 꺼져 있거나 지원되지 않는 환경에서는 **완성된 로고가 정상적으로 표시**되어야 함

## 1. 참조 이미지 분석

첨부 이미지를 먼저 확인하고 다음을 기록한다.

- 이미지 형식, 해상도, 배경 투명도, 실제 로고의 bounding box
- 로고가 단색의 일정한 굵기인 **monoline stroke**인지, 굵기 변화가 있는 **calligraphy / filled shape**인지
- 획의 시작점과 끝점, 획별 연결 관계, 교차점, 끊어 쓰기 여부
- 레터링의 각도, 곡률, 끝단 형태(round/butt), 배경 및 색상
- 이미지의 흐림, 안티앨리어싱, 그림자, 노이즈 등 벡터화 전에 제거할 요소

**결정 기준:** 일정한 두께의 필기선이면 **centerline stroke 방식(A)**을 우선 적용한다. 캘리그래피처럼 두께가 변하면 **outline + reveal mask 방식(B)**을 적용한다. 두 방식의 장점을 결합해야 하면 획별로 혼용한다.

## 2. SVG 재구성

### A. Centerline stroke — 일정한 선 굵기

1. 첨부 이미지의 각 획 중심선을 추적한다. 래스터 이미지를 자동으로 외곽선만 벡터화한 결과를 그대로 사용하지 않는다.
2. 가능한 한 적은 수의 SVG `<path>`와 cubic Bézier(`C`, `S`)로 곡선을 정리한다.
3. 실제 필기 방향에 맞춰 경로 시작점, 끝점, 획 순서를 설정한다.
4. `fill="none"`, `stroke="currentColor"`, 적절한 `stroke-width`, `stroke-linecap`, `stroke-linejoin`을 사용한다.
5. 끊어진 획을 무리하게 하나로 연결하지 않고 필요한 경우 복수의 `<path>`로 분리한다.

### B. Outline + reveal mask — 굵기 변화가 있는 손글씨

1. 글자의 **보이는 외곽선**을 폐곡선 SVG path로 추적하여 원본 실루엣을 보존한다.
2. 표시할 완성 로고는 `<path fill="currentColor">`로 구성한다.
3. 별도의 **획 중심선(reveal path)**을 필기 방향으로 구성한다.
4. 충분한 폭의 reveal path를 `<mask>` 또는 `<clipPath>`에 사용해 채워진 원본 글자 형태를 순차적으로 드러낸다.
5. 교차 영역이 너무 일찍 표시되거나 가려져야 할 부분이 노출되는 경우 획을 분리하고 마스크를 단계별로 제어한다.

**중요:** 단순 이미지 윤곽 추적 결과를 `stroke-dashoffset`으로 애니메이션하면 글자 *외곽선*만 그려질 수 있다. 굵기가 변하는 서명에서 실제 필기 효과를 구현하려면 위 B 방식이 필요하다.

### 공통 SVG 정리

- 내용에 꼭 맞는 `viewBox` 설정. 화면 크기는 CSS로 조절해 원본 비율 유지
- 불필요한 그룹, 메타데이터, 겹치는 점 및 지나치게 많은 앵커 제거
- 장식이 아닌 배경 픽셀 제거; 의도된 질감은 원본 충실도와 성능을 비교해 선택
- `currentColor`를 기본으로 하되 원본이 다색이면 색상별 별도 path 유지
- 생성된 SVG를 브라우저에서 원본 이미지와 겹쳐 비교하여 형태를 검수

## 3. Draw-on 애니메이션 구현

### A 방식: stroke-dashoffset

- 각 path의 길이를 `getTotalLength()` 또는 SVG `pathLength="1"` 정규화로 처리한다.
- 초기 상태에서 `stroke-dasharray`와 `stroke-dashoffset`을 동일한 길이로 설정해 보이지 않게 한다.
- 애니메이션 동안 `stroke-dashoffset`을 `0`으로 변화시켜 선을 드러낸다.
- 획이 여러 개라면 자연스러운 필기 순서에 맞춰 각 획에 `animation-delay`와 `duration`을 배분한다.
- **획마다 순서가 필요하면 전부 같은 애니메이션을 동시 실행하지 않는다.** 실제 필기 순서를 우선한다.

### B 방식: 마스크 기반 드로잉

- 정교한 완성 로고는 `fill`로 렌더링하고, `mask` 내 중심선의 `stroke-dashoffset`을 애니메이션한다.
- 획 굵기가 큰 구간에는 마스크의 stroke 폭과 형상을 조정하거나 추가 reveal shape를 사용한다.
- 획 간 교차/중첩에서 잘못된 노출이 없는지 프레임별로 확인한다.

### 애니메이션 동작 사양

| 항목 | 기본값 | 비고 |
| --- | --- | --- |
| 총 재생 시간 | 4초 | 실제 획 수와 길이에 맞춰 변경 |
| Easing | `ease-in-out` | 자연스러운 필기 속도 |
| 반복 | `alternate infinite` | 그리기 ↔ 지우기 |
| 획 진행 | 필기 순서대로 | 필요 시 획별 duration/offset 지정 |
| 색상 | `currentColor` | 라이트/다크 모드 대응 |
| 크기 | 반응형 | SVG `viewBox`와 CSS 사용 |
| Reduced Motion | 완성형 정적 로고 | `prefers-reduced-motion: reduce` |

## 4. React/Next.js 통합

권장 구조:

```text
src/
├── assets/
│   └── signature.svg             # 정적 원본 SVG
├── components/
│   ├── SignatureLogo.tsx         # 접근성 및 재사용 가능한 로고
│   └── SignatureLogo.module.css  # 모션 및 reduced-motion
└── lib/
    └── signature-paths.ts        # TSX에서 사용할 경우 경로 데이터
```

- `SignatureLogo`가 `className`, `size`, `title`, `animated` 속성을 받도록 구성한다.
- 링크로 쓰일 경우 Next.js `<Link>`와 조합하되 SVG 자체는 레이아웃과 분리한다.
- SVG에 `<title>`/`aria-label`을 지정한다. 장식용 중복 아이콘이면 `aria-hidden="true"`.
- 불필요한 JS 기반 per-frame 업데이트를 피하고 **CSS/SVG 애니메이션을 우선 사용**한다.
- 여러 획의 복잡한 타임라인이 필요한 경우에만 Motion을 도입한다.
- Server/Client Component 경계를 최소화한다. JS가 필요 없는 CSS 애니메이션이라면 Client Component로 만들지 않는다.

## 5. 검증 및 수용 기준

### 시각적 정확도

- [ ] 원본의 글자 형태, 선 흐름, 기울기, 비율이 유지된다.
- [ ] 주요 교차점, 연결부, 시작/끝점이 어색하지 않다.
- [ ] 완성 상태에서 원본과 오버레이 비교 시 눈에 띄는 구조적 차이가 없다.
- [ ] 확대(예: 4배)해도 픽셀화 없이 렌더링된다.

### 애니메이션

- [ ] 로고가 외곽선이 아니라 **실제 필기 흐름에 따라** 드러난다.
- [ ] 획 순서, 교차점 노출, 선이 이어지는 타이밍이 자연스럽다.
- [ ] 재생 종료/반복 전환 시 선이 깜빡이거나 갑자기 나타나지 않는다.
- [ ] 초기 렌더링과 hydration에서 잘못된 일시 표시(FOUC)가 없다.
- [ ] `prefers-reduced-motion: reduce` 환경에서 완성된 로고가 표시된다.

### 품질 및 접근성

- [ ] 모바일/데스크톱, 라이트/다크 테마에서 식별 가능하다.
- [ ] SVG 주변 여백이 과도하지 않고 크기 조절 시 잘리지 않는다.
- [ ] 빌드/타입 검사/린트가 통과한다(해당 프로젝트에 설정된 경우).
- [ ] 시맨틱한 접근성 레이블이 제공된다.

## 6. 작업 순서 및 결과물

1. **Image review:** 원본 이미지의 유형(A/B)과 필기 획 순서 식별
2. **Trace:** 베지어 경로 추출 및 필요 시 마스크 경로 제작
3. **Refine:** 원본 대비 오버레이 검수, path 수 및 좌표 정리
4. **Animate:** CSS 기반 draw-on, 역재생/반복, 획별 타이밍 적용
5. **Integrate:** React 컴포넌트 작성 및 프로젝트 스타일에 연결
6. **Validate:** 다양한 크기, 테마, reduced-motion 및 빌드 확인
7. **Deliver:** `.svg`, `.tsx`, `.module.css`와 간단한 사용 예시 제공

## 7. 실행 지침 (이미지가 첨부되면)

1. 먼저 원본 이미지를 읽고 분석한다. 이미지가 없으면 SVG를 임의로 만들어 원본이라고 주장하지 않는다.
2. 사용자에게 이미 확인된 기술 스택이나 옵션을 다시 묻지 않는다. 별도 정보가 없으면 위 기본값으로 구현한다.
3. 첨부 이미지에 맞는 A/B 방식을 선택하고, 필요하다면 두 방식을 혼합한다.
4. **원본 이미지 → SVG 원본 → 실제 동작하는 애니메이션 컴포넌트**까지 완료한다. 스크린샷이나 정적인 이미지 생성만으로 대체하지 않는다.
5. 최종 답변에는 선택한 벡터화 방식, 파일별 역할, 실행법, 원본 대비 남은 오차를 짧게 정리한다.

### 참고 구현

- bendd.me의 [signature.tsx](https://github.com/jaem1n207/bendd/blob/main/src/components/signature.tsx)
- [signature-path.ts](https://github.com/jaem1n207/bendd/blob/main/src/lib/signature-path.ts)
- [tailwind.config.ts](https://github.com/jaem1n207/bendd/blob/main/tailwind.config.ts) — `signature 4s ease-in-out alternate infinite`

**주의:** 레퍼런스는 애니메이션 구현 방식만 참고한다. 실제 로고의 SVG 좌표/디자인을 복사하지 않고 사용자가 첨부한 이미지를 기준으로 새로 구축한다.
