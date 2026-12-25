컬러헌팅
========

Vite, TypeScript, SolidJS 2 기반의 컬러 팔레트 실험용 웹 프론트엔드입니다.


개발 환경
---------

이 저장소는 [mise]로 개발 도구 버전을 관리합니다.
Node.js 24와 Yarn 4를 사용합니다.

~~~~ bash
mise install
~~~~

프로젝트 명령은 `mise run`으로 실행합니다.

~~~~ bash
mise run install
mise run dev
mise run build
mise run test
mise run lint
mise run format-check
mise run e2e-android-webview
~~~~

로컬 개발 서버는 Vite가 실행합니다.

~~~~ bash
mise run dev
~~~~

소스 포맷은 oxfmt, 린트는 oxlint를 사용합니다.

~~~~ bash
mise run format
mise run format-check
mise run lint
~~~~

Visual regression 테스트는 Storybook 스토리와 주요 상호작용의 화면을 `visual/baselines`의
기준 이미지와 비교합니다. Storybook을 먼저 빌드한 뒤 Playwright Chromium에서 실행합니다.

~~~~ bash
mise exec -- yarn playwright install chromium
mise run test-visual
~~~~

의도한 디자인 변경이라면 `mise run test-visual-update`로 기준 이미지를 갱신하고 함께 커밋합니다.
기준 이미지는 Linux Chromium에서 만들었습니다. 다른 운영체제에서는 플랫폼별 이미지가 따로 필요합니다.
웹 폰트는 네트워크 대신 npm 패키지에서 불러오며, npm에 없는 NeoDunggeunmo Pro는
NeoDunggeunmo로 대신합니다.

Android WebView 수동 저장 fallback은 adb와 Maestro로 로컬 에뮬레이터에서 확인할 수 있습니다.
Android Studio에서 에뮬레이터를 먼저 실행한 뒤 다음 명령을 사용합니다.

~~~~ bash
mise run e2e-android-webview
~~~~

이 명령은 Vite 개발 서버를 시작하거나 기존 `127.0.0.1:5173` 서버를 재사용하고,
`adb reverse`로 에뮬레이터에서 로컬 서버에 접근하게 한 다음 Maestro flow를 실행합니다.
기본 브라우저 패키지는 `com.android.chrome`이며 필요하면 `ANDROID_BROWSER_PACKAGE`로 바꿀 수 있습니다.

[mise]: https://mise.jdx.dev/
