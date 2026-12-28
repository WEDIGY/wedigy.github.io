# 개별 홀 사진 데이터 설정

기존 Firebase Realtime Database의 Rules에서 **rules 내부에 hallPhotos 항목만 추가**합니다. 아래 조각 전체를 기존 Rules와 교체하면 안 됩니다. 기존 halls / hallAdminMeta / adSlots 및 인증 규칙은 그대로 유지합니다. 기존 root read/write false도 유지합니다. 기존 마지막 항목 뒤 콤마를 추가하고 아래 JSON의 바깥 중괄호를 제외한 hallPhotos 항목을 붙여넣습니다.

```json
{
  "hallPhotos": {
    ".read": true,
    "$hallId": {
      ".write": "auth != null && (auth.uid === 'cHIBYR1VZ1VBdzbt62Spw3m5Qqy2' || auth.uid === '8jk4etaBgYVN2mgeeRquV3kksAG2')",
      ".validate": "newData.hasChildren(['name','hallName','sido','sigungu','source','cover'])",
      "name": {
        ".validate": "newData.isString() && newData.val().length <= 200"
      },
      "hallName": {
        ".validate": "newData.isString() && newData.val().length <= 200"
      },
      "sido": {
        ".validate": "newData.isString() && newData.val().length <= 200"
      },
      "sigungu": {
        ".validate": "newData.isString() && newData.val().length <= 200"
      },
      "source": {
        ".validate": "newData.isString() && (newData.val() === '업체 공식 제공' || newData.val() === '직접 촬영' || newData.val() === '이용 허가받은 사진')"
      },
      "cover": {
        ".validate": "newData.isString() && newData.val().length <= 1000 && newData.val().matches(/^https:\\/\\/(ik\\.imagekit\\.io|res\\.cloudinary\\.com)\\/.+$/)"
      },
      "extra1": {
        ".validate": "newData.isString() && newData.val().length <= 1000 && newData.val().matches(/^https:\\/\\/(ik\\.imagekit\\.io|res\\.cloudinary\\.com)\\/.+$/)"
      },
      "extra2": {
        ".validate": "newData.isString() && newData.val().length <= 1000 && newData.val().matches(/^https:\\/\\/(ik\\.imagekit\\.io|res\\.cloudinary\\.com)\\/.+$/)"
      },
      "extra3": {
        ".validate": "newData.isString() && newData.val().length <= 1000 && newData.val().matches(/^https:\\/\\/(ik\\.imagekit\\.io|res\\.cloudinary\\.com)\\/.+$/)"
      },
      "extra4": {
        ".validate": "newData.isString() && newData.val().length <= 1000 && newData.val().matches(/^https:\\/\\/(ik\\.imagekit\\.io|res\\.cloudinary\\.com)\\/.+$/)"
      },
      "$other": {
        ".validate": false
      }
    }
  }
}
```

공개 승인된 사진 URL 및 출처만 이 경로에 저장합니다. 관리자만 개별 ID 경로에 기록할 수 있습니다. 외부 원본에 민감한 정보나 견적서 등을 올리지 마세요.

게시 전 규칙 플레이그라운드 점검:
- 비로그인 GET /hallPhotos: 허용
- 비로그인 SET /hallPhotos/test: 거부
- 일반 로그인 계정 SET /hallPhotos/test: 거부
- 기존 관리자 SET /hallPhotos/test: name, hallName, sido, sigungu, source, cover를 갖춘 정상 데이터 허용
- 기존 관리자 SET: 잘못된 이미지 도메인 또는 추가 필드 거부
- 기존 halls / hallAdminMeta 권한이 변하지 않았는지 확인

실제 데이터는 관리자에서 사진 관리 버튼 → 개별 홀 → URL 및 출처 → 게시 권한 체크 → 저장. 대표 이미지 1장과 추가 이미지 4장까지 지원합니다. 사진을 삭제하면 웹사이트에 표시되지 않지만 이미지 호스팅 원본은 삭제하지 않습니다. 미등록 홀은 기존 텍스트 카드로 표시됩니다.
