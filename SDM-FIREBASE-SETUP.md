# 스드메·스냅 관리자 DB 연결
기존 운영 Rules를 먼저 다운로드하여 백업하세요. 아래 추가 규칙만 최상위 "rules" 객체 안에 병합합니다. 기존 halls, hallAdminMeta, community, 광고 등 규칙은 유지합니다. 기존 관리자 UID만 읽기·쓰기를 허용하고 일반 사용자는 published만 읽을 수 있습니다. 루트 공개 권한을 열지 마세요.

```json
"weddingServices": {
  ".read": "auth != null && (auth.uid === 'cHIBYR1VZ1VBdzbt62Spw3m5Qqy2' || auth.uid === '8jk4etaBgYVN2mgeeRquV3kksAG2')",
  ".write": "auth != null && (auth.uid === 'cHIBYR1VZ1VBdzbt62Spw3m5Qqy2' || auth.uid === '8jk4etaBgYVN2mgeeRquV3kksAG2')",
  ".validate": "newData.hasChildren(['revision','draft'])",
  "revision": { ".validate": "newData.isNumber() && newData.val() >= 1" },
  "draft": { ".validate": "newData.child('schemaVersion').val() === 1" },
  "published": {
    ".read": true,
    ".validate": "newData.child('schemaVersion').val() === 1"
  },
  "$other": { ".validate": false }
}
```

규칙을 게시한 후 기존 관리자 로그인 → 스드메·스냅 관리에서 연결을 확인합니다.
검수 저장은 draft에, 게시 적용은 선택 업체의 공개 데이터를 published에 저장합니다. 미확인 금액은 평균에서 제외합니다.
공개 자료는 published 및 집계 통계만 표시합니다. 수집 원본은 draft/chamArchive에 보관하며, 관리자 전용 참가격 자료 화면에서 열람·내보내기가 가능합니다. 이전 공개 저장소에 존재했던 원본 파일의 과거 Git 이력은 별도 정리가 필요합니다. 기존 웨딩홀 DB에는 쓰지 않습니다.
관리자 백데이터 JSON 다운로드로 검수본과 게시본을 보존하세요. 별도 Firebase 콘솔에서 전용 경로 JSON 백업/복원도 가능합니다.
