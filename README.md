# nonmoon

**읽던 곳에서 이어 읽고, 인용한 문장으로 돌아가는 논문 서가입니다.** PDF에서 문장을 선택하면 쪽수와 위치가 함께 저장됩니다. 인용 카드를 팀에 공유해도 내 메모는 나만 볼 수 있습니다.

[온라인 체험판 열기](https://jiho6367-design.github.io/nonmoon/) · [41초 시연 보기](https://jiho6367-design.github.io/nonmoon/nonmoon.mp4) · [팀 제출본](https://github.com/jiho6367-design/nonmoon/tree/second-main22) · [검증 기록](docs/VERIFICATION.md)

[![온라인 체험판의 논문 서가. 최근 읽은 쪽과 여섯 편의 가상 예제가 보입니다.](docs/images/archive.png)](https://jiho6367-design.github.io/nonmoon/)

## 한 문장을 따라가 보세요

1. [체험판](https://jiho6367-design.github.io/nonmoon/)에서 **7쪽부터 읽기**를 누릅니다.
2. ‘좋은 질문은 다시 읽을 곳을 알려 준다.’가 두 번 나옵니다. 아래쪽 문장을 드래그해 **선택한 문장 인용**을 누르고 **나만 보기**로 저장합니다.
3. **인용 카드 → 표로 보기 → 행 수정**에서 내 메모를 적고 저장합니다.
4. 카드를 눌러 원문을 열고 9쪽까지 읽습니다. 서가로 돌아가 논문을 다시 열면 9쪽에서 시작합니다.
5. 카드의 **p.7**을 눌러 두 번째 문장이 강조되는지 확인합니다.

![같은 문장이 두 번 등장하는 7쪽. 카드에서 선택한 두 번째 문장만 노란색으로 표시됩니다.](docs/images/reading.png)

## 실제 논문과 체험용 예제

| 구분 | 내 컴퓨터에서 사용 | 온라인 체험판 |
| --- | --- | --- |
| 자료 | 직접 올린 PDF와 로컬 계정 | 직접 만든 가상 문서 6편, 총 24쪽 |
| 저장 | 기본값은 `.data/`의 SQLite와 원본 PDF | 현재 탭의 `sessionStorage`. 초기화 가능 |
| 공유 | 같은 서버의 연구팀에 가입한 계정끼리 공유 | 공개 범위 선택만 체험. 다른 방문자에게 전송하지 않음 |
| 요약 | 원문 발췌, 직접 작성, 선택적으로 외부 AI 사용 | 예제 발췌와 직접 작성 |
| 내보내기 | 팀 JSON·CSV·BibTeX, 논문 Markdown·BibTeX | 예제 PDF 열기와 다운로드 |

체험판은 로그인이나 파일 업로드 없이 열립니다. 브라우저에 임시로 남는 예제 공간이므로 실제 연구 자료나 민감한 메모는 입력하지 마세요. 직접 작성한 기록을 계속 보관하려면 로컬판을 사용하세요.

## 로컬 실행

[Node.js 24.x](https://nodejs.org/)와 npm을 사용합니다. 별도 DB 서버나 API 키 없이 시작할 수 있습니다.

**Windows**에서는 [main ZIP](https://github.com/jiho6367-design/nonmoon/archive/refs/heads/main.zip)을 모두 풀고 `START_Windows.bat`를 실행합니다. 처음 설치할 때 인터넷이 필요합니다. 터미널에 주소가 표시되면 [로컬 서가](http://127.0.0.1:4000/)를 여세요. 실행 창을 닫거나 `Ctrl+C`를 누르면 서버가 멈춥니다.

터미널에서는 아래 명령으로 실행합니다.

```sh
git clone https://github.com/jiho6367-design/nonmoon.git
cd nonmoon
npm ci
npm run build
npm start
```

1. **회원가입 → 연구팀 만들기**로 개인 서가를 만듭니다. 혼자 써도 됩니다.
2. **논문 추가**에서 PDF 한 개를 올립니다. 파일당 최대 20MB, 300쪽입니다.
3. 함께 읽으려면 같은 서버에 동료 계정을 만든 뒤 **팀 관리 → 팀원 추가**에서 가입한 이메일을 입력합니다.

기본 주소는 이 컴퓨터에서만 열립니다. 다른 PC에서 접속하는 공개 서버 설정은 포함하지 않습니다. **샘플 연구 공간 둘러보기**는 로컬 서버에 연습용 계정을 만듭니다. 로그아웃하면 그 계정으로 다시 들어갈 수 없습니다.

## 메모와 출처를 다루는 방법

- 논문 파일과 요약은 팀 자료입니다. 새 인용 카드는 기본으로 비공개입니다. 작성자만 카드 본문과 공개 범위를 바꾸거나 카드를 삭제할 수 있습니다.
- **팀에 공유**를 선택하면 팀원이 인용문, 출처, 주제, 키워드, 팀 메모를 봅니다. 내 메모와 북마크, 마지막으로 읽은 쪽은 각자 관리합니다. 공유를 취소하면 동료가 적은 개인 메모는 동료의 **보관 메모**에 남고 원문 연결이 끊어집니다.
- 팀과 논문 내보내기에는 비공개 카드와 개인 메모가 들어가지 않습니다. 이미 내려받은 파일은 회수할 수 없습니다.
- 기본 요약은 본문을 읽을 수 있는 쪽 중 최대 6쪽에서 발췌합니다. 쪽수로 원문을 확인할 수 있습니다. 직접 수정하면 이전 출처 표시를 지웁니다.
- 스캔본 등에서 글자를 선택하기 어렵다면 **인용 카드 작성**으로 문장과 쪽수를 직접 입력합니다. 수동 인용이나 문장·쪽수 변경 후에는 해당 쪽만 엽니다. OCR은 제공하지 않습니다.

![카드 표에서 인용문과 출처, 팀 메모, 내 메모를 나란히 확인하는 화면](docs/images/table.png)

## 데이터 보관과 개발

**업데이트 전에 앱을 종료하고 `npm run backup`을 실행하세요.** `backups/` 아래에 DB와 PDF가 함께 복사됩니다. 백업에는 계정, 로그인 세션, 개인 기록도 있으므로 공개 저장소에 올리지 마세요. 복원 방법과 기존 자료 처리 기준은 [운영 안내](docs/LOCAL.md)에 정리했습니다.

```sh
npm run dev
# 개발 서버를 종료한 뒤 검사합니다.
npx playwright install --only-shell chromium
npm run format:check
npm run verify
```

`npm run build:demo`로 예제 전용 파일을 만들고 `npm run preview:demo`로 [공개판 미리보기](http://127.0.0.1:4174/nonmoon/)를 엽니다. GitHub Pages에는 검사에 통과한 `dist-demo/`만 배포합니다.

## 프로젝트 이력과 기여

대학교 팀 프로젝트의 [제출본](https://github.com/jiho6367-design/nonmoon/tree/second-main22)은 `fbd273a`에 보존했습니다. 팀 README에 기록된 강지호의 역할은 팀장, 백엔드 통합, 인용 카드와 검색·필터 기능 등입니다. 팀원별 역할과 당시 시연 자료는 [원본 README](https://github.com/jiho6367-design/nonmoon/blob/fbd273a7207e352056d7dec590ccbac0527f2c28/README.md)에 있습니다.

`main`은 제출본 이력과 [기존 개인 개선판](https://github.com/jiho6367-design/nonmoon/tree/e7051151cc91043e1b2eea18a6cc0d9d0509abfb)을 이어갑니다. 강지호가 개선 방향과 공개 범위를 정하고 AI 코딩 도구를 활용해 설계, 구현, 테스트와 배포를 진행했습니다. 이번에 추가한 문장 위치 복원, 개인 메모 분리, 정적 체험판은 개인 개선 작업입니다.

[개선 과정과 설계](docs/DEVELOPMENT_LOG.md) · [제출본 코드 검토](docs/CODE_REVIEW.md) · [실행과 복원](docs/LOCAL.md) · [테스트 결과와 한계](docs/VERIFICATION.md)
