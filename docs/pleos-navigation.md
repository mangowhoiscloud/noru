# Pleos 내비 안내 연결과 웹 시연 경로

2026년 11월 3일 확인입니다. 노루의 Android 셸에 NaviHelper 3.0.5를 연결했습니다. 차량 내비가 보내는 상태, 다음 회전, 목적지까지 남은 거리·시간, 현재 위치를 웹 화면으로 전달합니다. 현재 경로를 새로 설정하거나 취소하지 않는 읽기 전용 연결입니다.

같은 날 15:50 KST에 APK를 설치했고, 실제 WebView에서 SDK 조회 결과가 전달되는 것을 확인했습니다. 당시 차량 내비에는 활성 경로가 없었습니다. `SAFE_GUIDING`, `isRouting=false`, 빈 회전 목록과 빈 목적지가 반환됐습니다. 이를 삼청공원 안내나 주행 중 상태로 바꾸어 표시하지 않습니다.

## 확인한 SDK 범위

| 데이터·동작 | 공개 인터페이스 | 노루의 적용 |
|---|---|---|
| 다음 회전 안내 | `getTBTInfo()` → `onTBTInfo(List<TBTInfo>)` | `type`, 안내 문장 `description`, 회전까지 거리 `distance`를 전달합니다. 거리는 m 단위입니다. |
| 목적지까지 남은 거리·시간 | `getDestinationInfo()` → `onDestinationInfo(DestinationInfo)` | `getRemainDistance()`와 `getRemainTime()`을 각각 `remainingDistanceM`, `remainingTimeSeconds`로 전달합니다. |
| 주행 정보 갱신 | `onDrivingInfo(DrivingInfo)` | 목적지와 경유지 이름, `distance`, `duration`을 전달합니다. |
| 현재 위치 | `getCurrentLocationInfo()` → `onCurrentLocationInfo(CurrentLocationInfo)` | 위도·경도·방향을 전달합니다. 노루의 시연 좌표로 덮어쓰지 않습니다. |
| 안내 상태 | `getRouteStateInfo()`, `onRouteStateInfo()`, `onNavigationStatus()` | SDK의 실제 상태값을 전달합니다. |
| 경로 생명주기 | 시작·완료·취소·종료·도착 콜백 | 경로가 바뀌거나 끝나면 이전 회전·거리 정보를 지우고 다시 조회합니다. |
| 목적지·경유지 설정 | `requestRoute()`, `requestRouteWithWaypoints()` | SDK에는 있지만 이번 노루 연결에서는 호출하지 않습니다. |
| 내비 화면 열기 | `requestNavigationScreen()` | SDK에는 있지만 이번 연결에서는 호출하지 않습니다. |
| 경로 좌표 전체·바탕 지도 | 검토한 NaviHelper 공개 메서드 목록에 해당 반환 API가 없습니다. | 삼청공원 웹 시연의 경로 도형과 차량 SDK의 현재 안내를 구분합니다. |

`DrivingState.distance`는 보관된 공식 문서에서 출발점부터의 거리로 설명되고, `duration`은 현재 위치부터의 예상 시간으로 설명됩니다. 따라서 `driving.distanceM`을 자동으로 남은 거리라고 해석하지 않습니다. 남은 거리 표시는 필드명이 명확한 `DestinationInfo.remainDistance`를 사용합니다. ETA 시각을 표시할 때는 콜백 시각에 `remainingTimeSeconds`를 더하고, 값이 오래되면 최신 정보로 취급하지 않습니다.

공식 출처는 [NaviHelper 조회](https://document.pleos.ai/docs/pleos-only/connect-sdk-pleos/NaviHelper/navi-helper/ai.pleos.playground.navi.helper/navi-helper/get-t-b-t-info), [TBTInfo](https://document.pleos.ai/docs/pleos-only/connect-sdk-pleos/NaviHelper/navi-helper/ai.pleos.playground.navi.data/t-b-t-info/entry), [DrivingState](https://document.pleos.ai/docs/pleos-only/connect-sdk-pleos/NaviHelper/navi-helper/ai.pleos.playground.navi.data/driving-state/entry)입니다. 배포된 JAR의 실제 메서드와 반환 타입도 대조했습니다. 요청 함수가 반환됐다는 사실만으로 조회나 안내 시작의 성공을 판정하지 않습니다.

## Android에서 웹으로 전달하는 데이터

신뢰하는 노루 페이지는 `window.NoruNative.requestNavigationState()`로 현재 상태를 요청합니다. Android는 `noru:navigation` 이벤트의 `detail`로 다음 형태를 전달합니다. 실제 콜백을 받기 전에는 해당 항목을 넣지 않습니다.

```typescript
type PleosNavigationSnapshot = {
  source: 'pleos';
  connected: boolean;
  updatedAt: number;
  tbt?: {
    updatedAt: number;
    items: { type: string; description: string; distanceM: number }[];
  };
  destination?: {
    updatedAt: number;
    name: string;
    remainingDistanceM: number;
    remainingTimeSeconds: number;
  };
  driving?: {
    updatedAt: number;
    destination: { name: string; distanceM: number; durationSeconds: number };
    waypoints: { name: string; distanceM: number; durationSeconds: number }[];
  };
  location?: {
    updatedAt: number;
    latitude: number;
    longitude: number;
    heading: number;
  };
  routeState?: { updatedAt: number; isRouting: boolean; naviMode: string };
  status?: { updatedAt: number; value: string };
  routeEvent?: {
    updatedAt: number;
    value: 'started' | 'ended' | 'cancelled' | 'arrived' | 'routingCompleted';
  };
  error?: { updatedAt: number; code: string };
};
```

모든 시각은 Unix epoch 밀리초입니다. 전체 `updatedAt`은 전달 시각이고 각 항목의 `updatedAt`은 해당 콜백을 받은 시각입니다. 재전달만으로 개별 데이터가 새로 조회된 것처럼 표시하지 않습니다. 재조회 요청은 700ms보다 잦게 보내지 않습니다.

Android 변경 파일은 `NoruNavigation.java`, `MainActivity.java`, `AndroidManifest.xml`, `app/build.gradle`입니다. 추가 권한은 `pleos.car.permission.NAVI_ROUTE` 하나입니다. 경로 변경 권한과 내비 화면 제어 권한은 추가하지 않았습니다. 기존 정차 판정과 음성 브리지는 유지했습니다.

## 실제 검증 결과

| 검사 | 결과 |
|---|---|
| SDK 조회 사전 확인 | 기존 기능 검증 앱으로 읽기 요청을 보냈습니다. 안내 비활성, 빈 회전 목록, 빈 목적지, 한국 좌표의 현재 위치를 받았습니다. |
| APK 빌드 | 기존 설치 JDK 21로 `assembleDebug`가 성공했습니다. 최초 Android Studio JDK 25 실행은 Gradle의 클래스 버전 불일치로 실패했고, JDK를 바꾼 재실행에서 통과했습니다. |
| APK 설치 | 현재 `emulator-5554`의 사용자 10에 업데이트 설치했습니다. 기존 앱 데이터를 지우지 않았습니다. |
| SDK 초기화 | `NoruNavigation: connected`를 확인했습니다. 기존 Pleos ON_DEVICE TTS와 STT도 초기화됐습니다. |
| WebView 전달 | 실제 페이지에서 `requestNavigationState()`를 호출했습니다. 1.5초 관찰 중 이벤트 5개를 받았고, 회전·상태·현재 위치·목적지 항목의 시각이 새로 갱신됐습니다. |
| 당시 실제 상태 | `SAFE_GUIDING`, `isRouting=false`, 회전 목록 0개, 목적지 이름 없음, 남은 거리·시간 0입니다. 내비 위치는 위도 37.4127212, 경도 127.094681, 방향 0입니다. |
| 활성 경로 안내 | 이번 설치 이후 새 경로를 만들지 않았으므로 실제 주행 중 회전 변경·도착은 미검증입니다. |
| 실차·웹 통합 화면 | 실차는 미검증입니다. 웹 배포 후 실제 WebView에서 지도와 상세 화면을 확인했습니다. 차량 내비게이션에는 연결됨과 활성 경로 없음이 표시됐고, 삼청공원 시연 영역은 별도로 표시됐습니다. |

APK의 SHA-256은 `4dd85cfd2a7afee47261474ed707ffd7ed701b129104d4fcac3d665fb27a6941`, 크기는 29,948,250바이트입니다. 설치 후 앱을 다시 열었으며 에뮬레이터를 재시작하지 않았습니다. 검증용 DevTools 포트 전달 9399는 제거했습니다.

## 웹 시연과 차량 안내를 구분하는 이유

NaviHelper는 Android 서비스 연결입니다. 정적 웹 배포만으로 이 서비스가 생기지 않습니다. 웹의 삼청공원 시연은 자체 지도와 저장한 경로를 재생하고, 차량 안내 영역은 `source: pleos`로 받은 현재 데이터를 보여줍니다. 차량의 경로 좌표를 받지 않은 상태에서 웹 시연의 경로선이나 식물 자라기 효과를 실제 차량 경로의 결과로 표시하지 않습니다.

앞선 로컬 검증은 이 구분을 뒷받침합니다. 11월 1일에는 실제 `TURN_RIGHT`, 회전까지 700m, `ROUTE_DRIVE` 콜백이 기록됐습니다. 11월 3일 10:47에는 별도 프로브가 강남역 기본 경로 시작과 14,000m·2,640초를 확인했습니다. 하지만 이번 조회 시점에는 경로가 비활성입니다. 과거 경로 시작 기록을 현재 안내 상태로 재사용하지 않습니다.

기본 내비의 바탕 지도는 앞선 REA와 11월 3일 실행 기록에서 CORAL의 `connect_empty` 스타일을 사용했습니다. 같은 환경에서 별도 MapLibre 앱은 도로와 지명을 표시했습니다. 따라서 웹의 3D 장면은 자체 지도 렌더링을 유지하고, SDK는 확인된 안내 데이터에 사용합니다. 기본 내비를 패치하거나 OEM 지도 자산을 웹에 복사하지 않았습니다.

## 로컬 근거

이번 근거는 Git에서 제외하는 `evidence/pleos-navigation/`에 보관합니다.

- `rea-navi-sdk.json`: NaviHelper 클래스 JAR의 REA 자산 조사입니다. Evidence ID는 `ev_f5937164de29ce5ebf6dfad120446c011dabe76bbb160234485ff14076f296ea`입니다. 정적 목록이며 실행 증거는 아닙니다.
- `public-signatures.txt`: 실제 3.0.5 JAR의 공개 메서드와 콜백입니다. JAR SHA-256은 `1802e8a1f4f68706765133157b170f62b76b0164a528a2f43550a896f7915d31`입니다.
- `readonly-live-probe.json`: 기존 프로브의 현재 조회 결과입니다. 최초 `run-as` 인수 순서 오류와 수정 후 읽기 결과를 함께 기록했습니다.
- `android-build-jdk21.log`, `apk-build.json`: 성공한 빌드와 APK 무결성 정보입니다.
- `native-callbacks.log`: 노루의 SDK 연결·상태·회전 콜백 및 음성 SDK 초기화 기록입니다.
- `webview-bridge-receipt.json`: 실제 WebView에서 수신한 이벤트 수와 최초·최종 데이터입니다.

이전 자료는 `/Users/mango/workspace/Roaddy/docs/Pleos_기능별/F-NAV-04_NaviHelper_안내_상태_정보_읽기.md`, `/Users/mango/workspace/bumpy-bloom/hyundai-contest/sdk-validation/runs/20261103-current-emulator-audit/검증결과.md`, 같은 폴더의 `roaddy-route-summary.json`입니다. 기존 원본은 수정하지 않았습니다.
