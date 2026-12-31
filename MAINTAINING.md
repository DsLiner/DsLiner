# GitHub 프로필 관리

[연구자 홈페이지](https://github.com/DsLiner/dsliner.github.io)의 공개 데이터에서 영어와 한국어 프로필을 함께 만듭니다. GitHub 프로필 첫 화면에는 `README.md`가 표시되고, 상단의 한국어 링크로 `README.ko.md`를 열 수 있습니다.

## 변경할 곳

- 홈페이지의 `content.json`에서 프로젝트 순서, 연결 주소와 논문 서지 정보를 관리합니다. 논문 수는 논문 목록에서 계산합니다.
- [특허·저작권 관리](https://github.com/DsLiner/dsliner.github.io/blob/main/docs/editing.ko.md#특허저작권-관리)에 따라 홈페이지의 `intellectualProperty`를 먼저 갱신합니다. 김현근이 발명자(`inventors`) 또는 개별 저작물의 저작자·기여자(`contributors`, `creditUrl`)로 명시된 항목만 게시합니다. 과제 참여나 실적 보고만으로는 포함하지 않습니다. 국내 특허는 출원별로 한 번만 집계합니다. 두 언어의 링크를 확인하고 해당 프로그램이 없을 때 저작권 항목이 숨겨지는지 점검합니다.
- 홈페이지의 `locales/en.json`과 `locales/ko.json`에서 소개, 프로젝트 설명, 출시 상태, 주제 이름을 관리합니다. 프로젝트 그림은 홈페이지의 언어별 카드 주소를 그대로 사용합니다.
- 이 저장소의 `render.mjs`에서 GitHub에만 들어가는 연구 소개, 대표 논문 선정과 해설, 브리핑 예시를 편집합니다. 대표 논문은 DOI로 찾습니다. 직접 추가하는 프로젝트에는 홈페이지에 한영 그림이 모두 있는지 확인합니다.

## 자동으로 추가되는 공개 저장소

[홈페이지의 공개 프로젝트 갱신 절차](https://github.com/DsLiner/dsliner.github.io/blob/main/docs/editing.ko.md)에 따라 먼저 홈페이지의 프로젝트 목록을 맞춥니다. `githubId`가 있는 항목은 이미지 없이 이름, 한영 설명, 저장소 링크를 표시합니다. 홈페이지 목록에 변경이 없는 날에도 프로필과 차이를 검사합니다.

## 갱신 절차

Node.js 18 이상으로 이 저장소에서 실행합니다. 인수로 홈페이지를 체크아웃한 디렉터리를 지정합니다. 같은 커밋에서 가져온 위 JSON 파일 세 개와 디렉터리 구조만 있어도 됩니다.

```sh
node render.mjs ../dsliner.github.io --write
node render.mjs ../dsliner.github.io --check
git diff --check
git diff -- README.md README.ko.md
```

`--check`는 파일을 바꾸지 않고 차이가 있으면 실패합니다. 두 언어의 수동 수정 여부를 모두 확인한 뒤에만 생성합니다. 수동 편집이 발견되면 변경 의도를 원본이나 생성기에 먼저 반영하고 빈 작업 디렉터리에서 재생성한 결과와 대조합니다.

언어 전환, 홈페이지, 프로젝트, 연구 실적 링크를 확인합니다. 변경된 한영 파일을 한 커밋으로 반영하고 차이가 없으면 커밋하지 않습니다.
