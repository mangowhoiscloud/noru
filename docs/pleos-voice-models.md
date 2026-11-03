# Pleos 음성 모델 구성과 노루 적용 범위

확인일은 2026년 11월 3일입니다. 이 문서는 에뮬레이터의 음성 구성과 조절 가능한 인터페이스를 정리합니다. 노루의 목소리 품질을 개선하기 위한 조사이며, 실차 검증 결과는 아닙니다.

Pleos의 음성 엔진은 Android 시스템 서비스와 별도 모델 패키지로 구성되어 있습니다. 앱용 SDK는 이 서비스에 요청을 전달합니다. 웹에서는 같은 SDK를 복사해 실행할 수 없습니다. 노루의 고정 안내는 미리 제작한 음성으로 통일하고, 차량에서 필요한 실시간 인식은 기존 Pleos 브리지로 연결하는 구성이 적합합니다. 이는 이번 조사에 따른 구현 제안입니다.

## 실제 기기와 분석 대상

조사 당시 `emulator-5554`가 연결되어 있었고 활성 Android 사용자는 10이었습니다. 이미 실행 중인 에뮬레이터를 사용했습니다. 시스템 설정, 모델 파일, 기본 화자, 설치된 앱을 변경하지 않았습니다.

| 대상 | 관찰한 구성 | 근거 종류 |
|---|---|---|
| 앱용 TextToSpeech SDK | 3.3.1 JAR입니다. `OnDeviceStreamTts`가 Android Binder의 `ITtsOnDeviceStream`을 호출합니다. | JAR bytecode |
| `ai.pleos.playground.caas` | 시스템의 `AmbientAiService.apk`입니다. 설치 버전은 `4.2.10-coral-aosp`, APK 크기는 62,247,556바이트입니다. | `adb pm path`, `dumpsys package`, 파일 크기 |
| `ai.pleos.gleoai.model.provider` | 시스템의 `LLMModelProviderSerivce.apk`입니다. APK 크기는 1,429,854,997바이트입니다. | `adb pm path`, 파일 크기 |
| 모델 패키지 | `connect-cas`와 `connect-vr-spokesman`의 Android release 1.17.1 자산 ZIP을 포함합니다. 각각 758,494,631바이트와 668,787,660바이트입니다. | APK의 버전 JSON과 ZIP 목록 |
| 합성·인식 엔진 | `libairspeech_tts.so`, `libairspeech_stt.so`, `libairspeech_epd.so`, `libbackend-onnxruntime.so`가 ARM64와 x86_64 경로에 있습니다. | APK 자산 목록 |

모델 패키지의 이름에 LLM이 포함되어 있어도 모든 자산을 하나의 언어 모델로 볼 수는 없습니다. CAS 자산에는 `TextToSpeechConfig.dat`, `SpeechRecognitionConfig.dat`, `EndPointDetectionConfig.dat`, 한국어 형태소·언어 모델·발음 정규화 자료가 함께 있습니다. VR/spokesman 자산에는 별도 GGUF 파일과 상태 파일도 있습니다. 파일 목록만으로 신경망의 전체 구조, 학습 방법, 실행 중인 모델을 확정하지 않았습니다.

## 화자와 말투 조절의 경계

| 항목 | 확인 결과 | 노루에서의 판단 |
|---|---|---|
| 화자 선택 | 공개 JAR에 `setSpeakerType(String)`이 있습니다. `OnDeviceStreamTts`의 코루틴이 요청 문자열과 호출 앱 패키지를 Binder의 `setSpeakerType`으로 전달합니다. | 차량 앱에서 비교할 수 있는 후보입니다. 허용 문자열과 실제 선택 결과는 별도 실행 검증이 필요합니다. |
| 화자 후보 | 패키지 내부 AirSpeech 문서의 Connect `SpeakerID`에는 한국어 화자 `SEOYOON`, `SIA`, `HAEUN`, `EUNWOO`, `DOHYUN`, `SANGHYEOK`, `EUNHYE`가 열거되어 있습니다. | 문서의 열거값이 현재 설치된 모든 음성의 사용 가능 여부를 보장하지는 않습니다. |
| 기본 화자 | APK 문자열에 `HAEUN`으로 되돌리는 메시지가 있습니다. | 정적 단서입니다. 이번 조사에서 실제 재생한 화자를 식별하지 않았습니다. |
| 속도·높이·볼륨 | 내부 C++ 문서는 `ProsodyConfig`의 pitch, rate, volume을 설명합니다. 내부 합성 인터페이스에는 `isSSML`도 있습니다. | 내부 엔진의 기능이며, 노루가 사용하는 공개 SDK의 조절 기능으로 확인된 것은 아닙니다. |
| SDK 조절 API | 검토한 3.3.1 공개 시그니처에는 속도·높이·호흡 설정 메서드가 없습니다. 언어, 화자, 오디오 속성, 오디오 구역은 있습니다. | 내부 기능과 공개 API를 구분합니다. 확인되지 않은 설정을 앱에 넣지 않습니다. |
| `speak(text, true)` | 두 번째 인수는 `isFinal`입니다. 완성된 발화의 마지막 텍스트 조각을 표시합니다. | SSML 활성화나 재생 중단 설정으로 사용하지 않습니다. |

`isFinal`의 의미는 현재 [Pleos 합성 시작·중지 문서](https://document.pleos.ai/docs/pleos-only/connect-sdk-pleos/TextToSpeech/start-and-stop)에서도 확인했습니다. 기존 노루의 `speak(text, true)`는 완성된 문장 전달에 맞는 호출입니다.

내부 엔진 문서에 운율 제어 기능이 있으므로 차량에서 더 세밀한 튜닝이 가능할 여지는 있습니다. 다만 공개 SDK에서 내부 합성기로 이어지는 SSML 전달 경로는 이번 조사에서 확인하지 못했습니다. 자연스러운 호흡을 위해 임의의 마크업을 공개 SDK에 넘기는 방법은 채택하지 않습니다.

## 웹 음성 제작에 반영할 점

고정 안내는 문장 단위로 제작하면 화자와 녹음 품질을 일정하게 유지할 수 있습니다. 문장 사이의 짧은 쉼을 음성에 포함하고, 이벤트 재생 대기열에서 문장 중간이 끊기지 않게 처리합니다. 길 안내와 사용자 응답은 우선 재생하고, 늦게 도착한 주변 친구 안내는 생략할 수 있습니다.

한국어 엔진의 인식 사전과 발음 정규화 자료가 분리되어 있다는 점도 참고할 수 있습니다. 노루의 친구 이름과 장소 이름은 합성 대본과 화면 문구를 함께 관리하고, 제작 후 해당 이름이 정확히 들리는지 검증해야 합니다. 기존 인식 엔진 자체의 정확도가 개선되었다고 표시하지 않습니다.

OEM 모델과 라이브러리는 로컬 분석 자료에만 보관합니다. 공개 사이트나 저장소에는 복사하지 않습니다. 이번 조사에서는 사용자 구독 인증, 서비스 토큰, 서버 음성 인증 정보를 읽거나 앱에 포함하지 않았습니다.

## 근거와 남은 검증

REA의 APK 자산 조사는 완료했습니다. 근거 ID는 `ev_2fe8d52cd65ecce80f790921d0800b7bbeabe638ab9da5a0de31a3785abd4869`입니다. APK 내부 목록을 읽은 결과이며, 실행 경로를 증명하지 않습니다. REA는 ZIP 중앙 디렉터리 목록만 확인했고, 대소문자만 다른 자산 이름의 충돌 가능성을 기록했습니다. 전체 압축 해제는 하지 않았습니다.

로컬 근거는 Git에서 제외하는 `evidence/pleos-voice-models/`에 있습니다.

- `rea-ambient-artifact.json`: REA 자산 목록과 한계입니다.
- `archive-inventory.json`: 두 APK의 SHA-256, 크기, 내부 파일 목록, 모델 버전입니다. 중첩 ZIP은 Python의 ZIP 파서로 확인했습니다.
- `speaker-type-bytecode.txt`: 공개 SDK에서 화자 문자열을 Binder로 전달하는 bytecode입니다.
- `classdot42_1_1speech_1_1api_1_1TextToSpeech.xml`: 패키지에 포함된 내부 C++ 합성 인터페이스 문서입니다.
- `classai_1_1umos_1_1airspeech_1_1swig_1_1TextToSpeech.xml`: 패키지에 포함된 내부 Java 합성 인터페이스 문서입니다.
- `namespacedot42_1_1speech_1_1api_1_1connect.xml`: 내부 화자 열거값입니다.

분석한 AmbientAiService APK의 SHA-256은 `df219cadd7ad8353d9c7cb8080741a7377615f869ac7ff8ef110c07c4faf50ad`입니다. 모델 제공 APK는 `7e00db5a74d662f9a0fde7f2c419d3090db9d920d67fa00c6dc05b05e5cf6267`입니다.

| 조사 질문 | 판정 | 남은 일 |
|---|---|---|
| 실제 음성 서비스와 모델 패키지가 어디에 있습니까? | 확인했습니다. | 실행 중인 개별 모델의 로딩 경로는 별도 확인이 필요합니다. |
| 화자를 선택하는 공개 SDK 경로가 있습니까? | 확인했습니다. | 화자별 요청 결과와 출력 오디오를 비교해야 합니다. |
| 공개 SDK에서 속도·호흡을 직접 조절할 수 있습니까? | 확인하지 못했습니다. | 내부 운율·SSML 기능이 공개 SDK 호출로 연결되는지 확인해야 합니다. |
| 모델을 웹에서 바로 실행할 수 있습니까? | 확인한 패키지는 Android Binder·JNI·네이티브 라이브러리 구성입니다. | 브라우저 실행 모듈은 확인하지 못했습니다. |
| 음성 품질이 개선되었습니까? | 이 조사는 품질 개선 검증이 아닙니다. | 동일 대본의 비교 청취와 실제 재생 시험이 필요합니다. |

REA의 Android 메서드 디컴파일은 현재 호스트에 필요한 `jadx-headless-mcp 0.7.1` JAR가 없어 실행되지 않았습니다. `rea-android-package.json`에 해당 진단이 있습니다. REA MCP 등록에도 drift가 있었으나, 설정을 바꾸거나 클라이언트를 재시작하지 않고 CLI의 자산 조사와 기존 JAR bytecode를 사용했습니다.
