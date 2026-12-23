# SeeD Learn 작업 규칙

SeeD Learn은 `index.html` 하나로 된 학습 앱입니다. `main` 에 들어간 것은 곧바로 학생이 쓰는 화면이 됩니다. 고치는 일은 따로 가지를 내어 하고, 풀 리퀘스트로 올립니다.

## 고칠 때

- 한 풀 리퀘스트에는 한 가지 일만 담습니다.
- 올리기 전에 `node tools/check_app.js index.html --before <고치기 전 파일>` 을 돌립니다. "통과"가 false 이면 올리지 않습니다.
- 풀 리퀘스트에는 무엇이 달라지나, 왜, 어떻게 시험했나, 되돌리는 법을 적습니다.

## Code Review Rules

- 학생 정보는 기기 밖으로 나가지 않습니다. 새로 밖에 접속하는 코드(fetch, XMLHttpRequest, WebSocket, sendBeacon, 새 글꼴·스크립트·그림 주소, 통계 도구)를 넣은 것은 P0 입니다.
- 학생 기록을 담는 저장 이름(`seed-learn-v1`, `seed-learn-village`, `seed-i18n-rec`, `seed-season`, `seed-wall`)을 지우거나 바꾸면서 옛 기록을 옮기지 않은 것은 P0 입니다.
- 누르는 곳은 52px 이상이고 이름이 있어야 하며, 키보드로도 쓸 수 있어야 합니다. 색만으로 뜻을 나타내지 않습니다. 움직임 줄이기 설정(`prefers-reduced-motion`)을 따릅니다. 어긴 것은 P1 입니다.
- 화면 글은 한국어, 영어, 스페인어를 함께 고칩니다. 한 언어가 빠진 것은 P1 입니다.
- 수학과 과학의 사실이 틀린 것은 P1 입니다.
- 묶인 라이브러리 코드의 모양이나 취향 차이는 짚지 않습니다.
