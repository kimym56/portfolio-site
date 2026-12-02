# Animation Improvement Audit / 애니메이션 개선 검토

Date / 작성일: 2026-09-23

Implemented / 구현 완료: 2026-10-05 — recommended fixes 1–4 are implemented in the working tree and passed task/integration review. The combined checks passed 31 unit tests and all 25 new Chromium cases. See [verification results and baseline failures](README.md#final-verification--2026-10-05). Optional lightbox transitions and user-controlled comparison playback remain unimplemented.

2026-10-05 기준으로 권장 개선 사항 네 가지를 작업 트리에 구현하고 개별·통합 검토를 마쳤습니다. 단위 테스트 31개와 새 Chromium 테스트 25개가 통과했습니다. [검증 결과와 기존 실패 항목](README.md#final-verification--2026-10-05)을 참고하세요. 선택 사항인 이미지 확대 전환과 비교 영상 수동 재생은 추가하지 않았습니다.

Preimplementation recheck / 구현 전 재검토: 2026-10-05 — source inspection confirmed all four issues before drafting plans 003–006. The recommendations and original scope notes below record that earlier audit, rather than the current implementation status.

Correction / 정정: The 900ms hero note below records the earlier design. The current working tree uses a 280ms portrait dissolve; preserve the current hero implementation. Editorial reveals still use 600ms. 아래의 히어로 900ms 문구는 이전 설계 기준입니다. 현재 작업 트리는 인물 이미지에 280ms 전환을 사용하므로 현재 구현을 유지하세요. 본문 등장 효과는 여전히 600ms입니다.

Based on the animations.dev audit, scroll-animation, and accessibility skills.
animations.dev의 애니메이션 검토, 스크롤 애니메이션, 접근성 스킬을 기준으로 작성했습니다.

## English

### Recommended improvements

| Priority | Location | Finding and recommendation |
| --- | --- | --- |
| High | [Detail reveals](../components/project-detail.tsx), line 119 | **Prevent invisible content.** Rows require 35% visibility before appearing; sufficiently tall rows may never qualify. The missing-`IntersectionObserver` fallback also leaves them hidden. Default to visible and trigger reveals from a small, reliably reachable intersection. |
| Medium | [Theme toggle](../components/theme-toggle.module.css), line 16; [project rows](../components/project-grid.module.css), line 55 | **Complete reduced-motion support.** Hover transforms still run with reduced motion and can activate on touch devices. Gate movement behind `prefers-reduced-motion: no-preference`, `hover: hover`, and `pointer: fine`; retain color feedback. Move an inner element so the clickable area stays stationary. |
| Medium | [Slides link](../components/projects-page-content.tsx), line 20; [reveal keyframes](../app/globals.css), line 246 | **Separate entrance and hover transforms.** The entrance animation’s persistent `transform: none` overrides the link’s hover translation. Keep the reveal on the outer element and animate its arrow on hover. |
| Medium | [Detail controls](../components/project-detail.module.css), lines 7 and 240 | **Enlarge Back and Close hit areas.** Back has no minimum target size; Close is only 24px tall. Give both at least a 44×44px clickable area while preserving their visual size. |

### Optional additions

- **Gentle image-lightbox transitions:** The [overlay](../components/project-detail.tsx), line 620, currently mounts instantly. Try a 200ms entrance and 150ms exit, using opacity plus a subtle `0.98 → 1` scale; use opacity only under reduced motion.
- **User-controlled demo playback:** [Comparison videos](../components/project-detail.tsx), line 394, correctly pause under reduced motion but provide no way to play. A representative poster and an explicit Play control would keep the demonstrations accessible.

### Existing choices to preserve

Preserve the documented 900ms hero crossfade and 600ms editorial reveals. They fit this portfolio’s intended pace and are deliberate design choices.

### Scope and verification

This is a source-code audit. Perceived smoothness has not been verified in a browser, and no application source files were changed. The recommendations are proposals, not implemented fixes. Line numbers refer to the code reviewed on the date above.

## 한국어

### 권장 개선 사항

| 우선순위 | 위치 | 발견한 문제와 개선 제안 |
| --- | --- | --- |
| 높음 | [상세 페이지 등장 처리](../components/project-detail.tsx), 119행 | **콘텐츠가 보이지 않는 상황을 방지하세요.** 현재는 행의 35% 이상이 보여야 등장합니다. 행이 충분히 길면 이 조건을 충족하지 못할 수 있습니다. `IntersectionObserver`가 없는 환경에서도 숨김 상태가 유지됩니다. 기본 상태를 표시 상태로 두고, 안정적으로 충족할 수 있는 작은 교차 영역을 기준으로 등장 효과를 시작하세요. |
| 보통 | [테마 토글](../components/theme-toggle.module.css), 16행; [프로젝트 행](../components/project-grid.module.css), 55행 | **동작 줄이기 설정을 호버 효과에도 적용하세요.** 현재 호버 이동은 동작 줄이기 설정에서도 실행되며, 터치 기기에서도 활성화될 수 있습니다. 이동 효과는 `prefers-reduced-motion: no-preference`, `hover: hover`, `pointer: fine` 조건에서만 적용하고 색상 피드백은 유지하세요. 내부 요소만 움직여 클릭 영역은 고정하세요. |
| 보통 | [슬라이드 링크](../components/projects-page-content.tsx), 20행; [등장 키프레임](../app/globals.css), 246행 | **등장 효과와 호버 효과의 transform을 분리하세요.** 등장 애니메이션이 끝난 뒤에도 유지되는 `transform: none`이 링크의 호버 이동을 덮어씁니다. 바깥 요소에는 등장 효과를 유지하고, 호버 시에는 내부 화살표를 움직이세요. |
| 보통 | [상세 페이지 버튼](../components/project-detail.module.css), 7행 및 240행 | **뒤로 가기와 닫기 버튼의 클릭 영역을 넓히세요.** 뒤로 가기 버튼에는 최소 클릭 영역이 없고, 닫기 버튼의 높이는 24px에 불과합니다. 시각적 크기를 유지하면서 두 버튼 모두 최소 44×44px의 클릭 영역을 확보하세요. |

### 선택적으로 추가할 개선 사항

- **이미지 확대 화면에 부드러운 전환 추가:** 현재 [오버레이](../components/project-detail.tsx), 620행은 즉시 나타납니다. 등장 200ms, 퇴장 150ms를 시작점으로 삼고, 투명도 변화와 미세한 `0.98 → 1` 크기 변화를 조합해 보세요. 동작 줄이기 설정에서는 투명도만 변경하세요.
- **사용자가 직접 데모를 재생할 수 있도록 지원:** [비교 영상](../components/project-detail.tsx), 394행은 동작 줄이기 설정에서 올바르게 일시 정지되지만, 직접 재생할 방법이 없습니다. 내용을 잘 보여주는 정지 이미지와 명시적인 재생 버튼을 제공하면 데모에 대한 접근성을 유지할 수 있습니다.

### 유지할 기존 설계

문서에 명시된 히어로의 900ms 크로스페이드와 본문 콘텐츠의 600ms 등장 효과는 유지하는 것을 권장합니다. 이 포트폴리오가 의도한 속도감에 맞는 의도적인 설계입니다.

### 검토 범위와 검증 상태

이번 검토는 소스 코드를 기준으로 진행했습니다. 브라우저에서 실제로 느껴지는 부드러움은 확인하지 않았으며, 애플리케이션 소스 파일은 수정하지 않았습니다. 위 내용은 구현 완료된 수정이 아닌 개선 제안입니다. 행 번호는 위 작성일에 검토한 코드를 기준으로 합니다.
