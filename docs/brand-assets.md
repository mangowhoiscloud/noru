# 노루 대표 이미지

2026년 11월 3일 사용자가 OpenAI Dots·Grok Bot을 참고한, 2D로 보이는 부드러운 3D 아이콘을 요청했습니다. 둥근 귀·짧은 뿔·점눈을 남겨 작은 크기에서도 노루를 알아볼 수 있게 했습니다.

- 원본: `public/brand/noru-mascot.png`
- 탭 아이콘: `public/icons/favicon-32.png`
- PWA 아이콘: `public/icons/icon-192.png`, `icon-512.png`, `maskable-512.png`
- Apple 터치 아이콘: `public/icons/apple-touch-icon.png`
- 링크 공유 이미지: `public/noru-social.png` (1200×630)

내장 imagegen으로 기존 자체 제작 노루 모델의 렌더링을 참고해 대표 이미지를 만들었습니다. 원본은 보존하고 브라우저 Canvas로 배포 크기와 공유 카드만 구성했습니다. `npm run dev` 실행 후 `/tools/brand-preview.html`을 열면 파생 PNG를 다시 만들 수 있습니다. 결과는 페이지의 `__NORU_BRAND__`에 있습니다. 다른 회사의 이미지·로고를 앱 에셋으로 복사하지 않았습니다.

## 참고 자료

- [OpenAI Dots 소개](https://openai.com/index/introducing-dots/)
- [Grok Bot의 캐릭터와 인터페이스 설계](https://x.ai/news/designing-grok-bot): 단순한 형태와 눈, 작은 크기에서의 식별성을 참고했습니다.

## 최종 눈빛 수정 프롬프트

사용자 피드백에 따라 두 눈에 작은 밝은 반사광과 은은한 윤기를 추가했습니다. 같은 내장 imagegen 도구로 편집하고 배포 이미지 전체를 다시 만들었습니다.

```text
Use case: precise-object-edit. Edit only the two eyes in this finished original Noru app icon. Keep the character's exact silhouette, position, antlers, ears, colors, cream muzzle, nose, matte material, lighting, pale sage background, canvas size, and generous margins unchanged. The eyes currently look dull: keep their small vertical capsule shape but make them lively and friendly by adding one clearly visible tiny warm-ivory highlight near the upper-left of EACH eye and a much subtler lower-right reflected glow. Give the eyes a soft dark-chocolate glossy depth while keeping the rest of the character matte. The highlights must remain legible at a 32px favicon size without becoming enormous anime eyes. Do not enlarge the eyes, add pupils, eyebrows, eyelashes, mouth, objects, text, borders, or change any other part of the image. Deliver one final square app icon.
```

## 최초 이미지 생성 프롬프트

```text
Use case: style-transfer / logo-brand. Create the final app mascot icon for NORU, a calm Korean driving-and-animal-collection app. The reference image is the current original Noru deer, provided ONLY for species and warm brown / cream identity. Redesign it into a very simple, memorable soft 3D character that reads like a clean flat 2D icon, informed by OpenAI Dots and Grok Bot's minimal shape-and-eyes character systems. A single rounded warm caramel roe-deer head, two large soft leaf-shaped ears, two short rounded forked antlers, tiny vertical dark capsule eyes, a very small dark nose, one simple cream muzzle patch. Friendly, calm, slightly curious. No eyebrows, no glossy anime eyes, no eye highlights, no realistic fur, no eyelashes, no tongue, no busy facial detail, no hard outlines. Matte clay, extremely gentle volume and ambient shading, orthographic near-front view, strong clean silhouette, generous separation between antlers. Square 1024x1024 icon, all visible subject pixels contained in the central 72% of the square so circular and squircle masking preserve ears and antlers. Flat pale sage background #e8efdd filling the entire square with no rounded app tile, no border, no text, no wordmark, no watermark. This is an original deer identity, not an OpenAI or xAI logo. Production quality, concise elegant forms.
```
