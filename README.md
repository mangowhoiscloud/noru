<p align="center">
  <img src="public/noru-social.png" alt="노루 · 함께 떠나는 숲길" width="840">
</p>

# 노루 · 함께 떠나는 숲길

**노루(Noru)**는 3D 지도 주행, 동물 수집, 오프라인 PWA 마당, Pleos 차량 연동을 제공하는 웹·Android 시제품입니다.

- **공개 데모**: https://noru.mangowhois.ai
- **에셋 팩**: [자체 제작 CC0 동물 GLB 7종](https://noru.mangowhois.ai/models/noru-animal-pack.zip)
- **소스**: [mangowhoiscloud/noru](https://github.com/mangowhoiscloud/noru)

---

## 핵심 기능

| 영역 | 동작 |
|---|---|
| **3D 주행·탐험** | 기본 코스는 안국~삼청공원 `2.3432km`를 `48초`에 재생합니다. 정차 중 지도 위 동물을 누르거나 주행 중 자동 초대로 동물을 수집합니다. |
| **목적지 길 찾기** | 음성 또는 텍스트로 출발지와 목적지를 검색합니다. 선택한 자동차 경로에 남은 길, 지나온 길, 풀 성장, 회전 안내를 적용합니다. |
| **성장·보상** | 첫 만남마다 `80 XP`를 지급하며 중복 지급은 막습니다. 7종을 모두 만나고 여정을 마치면 `680 XP`, 레벨 4, 여정 1회가 됩니다(여행자 레벨 `200 XP`, 친구 레벨 완료 여정 2회 단위). |
| **시간대·조명** | 상단 해/달 위젯 드래그, 방향키, `Home`/`End`, 자동 재생으로 `00:00~24:00`을 조절합니다. 밤에는 차량 전조등, 가로등, 마당 조명, 식물이 켜집니다(실제 천문 계산이 아닌 미술적 주기). |
| **오프라인 PWA 마당** | 최초 온라인 상태에서 **오프라인 마당 준비 완료**를 확인하면 연결 없이도 3D 마당, 수집 동물 상세, 레벨, 저장 여정을 엽니다. 지도·주행·새 수집·웹 음성 인식은 연결이 필요합니다. |
| **전용 음성 안내** | 한국어 안내 `56개` MP3(`48 kHz`, `128 kbps`, Qwen3-TTS 1.7B CustomVoice 로컬 합성)를 정적 배포하고 오프라인 캐시에 포함합니다. 유료 실시간 TTS 서버나 API 키를 앱에 넣지 않습니다. |

---

## 설계 메커니즘

- **좌표·렌더링 안정성**: 지도, 차량, 장애물은 같은 Mercator 좌표계를 씁니다. 프레임당 진행 시간 상한을 `50ms`로 제한해 탭 전환 뒤 차량 위치 점프를 막습니다. 패널이 열리면 뒤쪽 지도 렌더링을 멈추고 모바일 픽셀 비율을 최대 `2`로 제한합니다.
- **충돌 배제 배치**: OpenFreeMap 벡터 타일 기반 `world-obstacles.json`으로 건물·수역·도로와 모델 반경을 함께 검사합니다. 지나온 길 양옆의 풀은 차량 뒤 `13m`에서 자라기 시작해 `37m`에서 완성되며, 회전·도착 지점 앞뒤 `12m`는 비웁니다.
- **로컬 프로필·백업**: 로그인 없이 익명 프로필 ID를 `noru.profile.v1`에 저장합니다. 계정 동기화는 지원하지 않으며, JSON 내보내기·검증 후 복원과 적용 직전 로컬 백업을 제공합니다.
- **음성 대기열 제어**: 친구 안내는 앞 문장 뒤에 이어지고 정차·사용자 명령은 대기 안내를 취소합니다. 웹 `SpeechRecognition`은 최대 3개 후보를 검사해 저신뢰·상충 명령을 버립니다. 레벨 `1~12`와 친구 수 `0~7`은 전용 문장으로 읽습니다.
- **차량 안전 잠금 (Pleos Android 셸)**: 패키지 `ai.mangowhois.noru`는 `ai.pleos.playground.car`와 Android Car API에서 **기어 `P(4)` · 속도 `0` · UX 제한 없음**이 확인될 때만 상세 화면을 엽니다. 신호를 모르면 잠그며 차량 제어 권한은 요청하지 않습니다. `NaviHelper 3.0.5`는 읽기 전용으로 연결하고 `20초`가 지난 정보와 비활성 경로는 무시합니다.

---

## 에셋과 라이선스

- **3D 모델**: 노루, 눈꽃 노루, 유니콘 노루, 다람쥐, 날다람쥐, 토끼, 숲 정령 7종을 Idle 및 Walk/Glide 애니메이션 포함 CC0로 자체 제작했습니다. 외부 OEM 이미지나 APK는 공개 배포에 포함하지 않습니다.
- **글꼴**: 제목은 고운돋움([OFL](public/fonts/GowunDodum-OFL.txt)), 수치·조작은 Pretendard를 자체 호스팅합니다.
- **브랜드 자산**: `public/brand/noru-mascot.png`, `public/noru-social.png` ([제작 기록](docs/brand-assets.md)).

---

## 실행과 배포

### 웹 (Vite · TypeScript · Cloudflare Workers)

```sh
npm ci
npm test
npm run build
npx wrangler dev --port 8789
# 별도 터미널 (http://127.0.0.1:4196)
npm run dev
```

배포 산출물은 `dist/`이며 `npm run deploy`로 Cloudflare Worker(`noru.mangowhois.ai`)에 올립니다. Vite 개발 서버는 서비스 워커를 등록하지 않으므로 오프라인 PWA 검증은 `npm run build && npm run preview`로 실행합니다.

### Android / Pleos 셸 (Java 21 · Android SDK 34)

```sh
JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home ./android/gradlew -p android assembleDebug
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n ai.mangowhois.noru/.MainActivity
```

---

## 검증 결과와 한계

### 측정한 검증 결과
- **빌드·단위 테스트**: TypeScript/Vite 빌드 및 동작 테스트 **48건** 통과(배치·충돌, 7종 수집·중복 방지, 음성 대기열·중단·정차 인식, 서비스 워커 오프라인·캐시 복구, 익명 프로필·백업 왕복).
- **오프라인·반응형 UI**: 네트워크·HTTP 캐시 차단 상태에서 친구 3종(`240 XP`, 레벨 2)과 3D 마당 복원을 확인했습니다. `320×568`, `390×844`, `844×390` 화면에서 가로 넘침이 없었습니다.
- **전체 여정**: 새 프로필에서 `48초` 주행 후 7종·`680 XP`·레벨 4·여정 1회·`2.3432km` 기록과 새로고침 복원을 확인했습니다.
- **주행·화면 전환 정합성**: 3초 주행 48프레임에서 최대 프레임 이동은 약 `2.04m`였고 `5m` 초과 점프는 `0건`이었습니다. 전체 화면 전환(`960×600` ↔ `2048×988`) 28표본에서 지도·3D 렌더러 크기가 일치했고 경로 좌표 오차는 `0.001px` 미만이었습니다.
- **Pleos 에뮬레이터**: APK 설치 후 `parked=true source=aaos`, Pleos TTS/STT 초기화, 읽기 전용 `NaviHelper` 연결과 비활성 경로 응답을 확인했습니다.

### 검증하지 않은 범위
- 실차 운용, 스토어 승인, 실제 사용자 발화 STT 정확도, 모든 기기의 프레임률은 검증하지 않았습니다.
- 실제 GPS 기반 연속 안내, 실시간 교통, 계정 동기화, 활성 내비 전 구간 안내는 연결하지 않았습니다.

---

## 상세 문서

- [목적지 검색과 선택한 길의 숲](docs/destination-routing.md)
- [지나온 길과 숲의 성장](docs/living-route.md)
- [노루의 목소리](docs/noru-voice.md) · [Pleos 음성 모델 조사](docs/pleos-voice-models.md)
- [Pleos 내비 연결](docs/pleos-navigation.md)
- [브랜드 자산](docs/brand-assets.md) · [PWA·프로필 검증 기록](docs/verification-20261103.md)
