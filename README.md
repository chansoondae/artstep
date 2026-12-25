# 전시, 어디까지 가 봤니? · 아트프렌즈

"전시, 어디까지 가 봤니?" 올해 서울에서 본 전시와 다녀온 갤러리를 남기는 모바일 웹앱.
지도에서 동네를 고르고, 다녀온 갤러리와 본 전시를 표시하면 벌집 스크래치 맵이 채워지고 레벨과 얼굴이 열립니다.

## 실행

```bash
npm install
# .env.local 파일을 만들고 아래 "Google 키 설정" 표의 변수를 넣기
npm run dev                  # http://localhost:3000
```

휴대폰에서 보려면 같은 Wi-Fi에서 `http://<맥 IP>:3000` 에 접속하세요. 위치(주변 탭)는 HTTPS나 localhost에서만 동작합니다.

## 화면

| 경로 | 내용 |
| --- | --- |
| `/` | 서울 일러스트 지도 + 동네 선택, 동네별 진행률 |
| `/area/[id]` | 동네 소개, 걷기 코스, 갤러리 목록/지도 |
| `/gallery/[id]` | 방문 표시(가 봤어요), 현재/지난 전시('봤어요'), 운영시간, 길찾기 |
| `/nearby` | 내 위치나 고른 동네에서 출발하는 코스 + 가까운 갤러리 20곳 |
| `/map` | 전체 갤러리 구글 지도 (다녀옴 / 아직 / 마감 임박) |
| `/all` | 갤러리·동네·전시·작가 검색 + 필터 |
| `/steps` | 점수, 동네 레벨, 스크래치 맵, 이름표와 얼굴 |
| `/rank` | 2026 전시 랭킹 4종목. 지금은 예시 이용자(`src/data/demoPeople.ts`)와 비교 |
| `/feed` | 추천 피드 시험판 (예시 이용자 기록). 설계: [docs/feed-recommendation.md](docs/feed-recommendation.md) |
| `/settings` | 화면 모드, 테마, 관리 화면 링크 |
| `/admin` | 갤러리·전시 데이터 현황 (읽기 전용, 로그인 없음) |

## 기록과 점수

- 기록은 이 기기의 localStorage 에만 저장합니다: `af-visits`(다녀온 갤러리), `af-seen`(본 전시), `af-profile`(이름표).
- 점수와 레벨은 저장하지 않고 기록에서 매번 계산합니다(`src/lib/progress.ts`). 화면에서는 `useProgress()` 만 사용하세요.
- 올해 전시(`useYearShows()`): 2026년에 열린 전시 중 '봤어요'를 누른 수. 위치로 방문을 확인하지 않는 자기 기록입니다.
- 코스(`src/lib/course.ts`): `가치 ÷ (걷기 + 관람 30분)` 이 큰 곳부터 최대 4곳. 안 가 본 곳, 진행 중인 전시, 7일 안에 끝나는 전시에 가산점이 있고 도착 시각에 닫은 곳은 뺍니다. 고른 뒤 가장 덜 걷는 순서로 정렬합니다. 공휴일 휴관은 반영하지 못합니다. 코스는 앱 안의 구글 지도에 번호 핀과 점선으로 그립니다. 구글이 한국 도보 경로를 주지 않아 점선은 방문 순서만 나타냅니다.

## 음성 해설 (지금은 쓰지 않음)

초기 오디오 가이드의 TTS 코드(`src/lib/tts.ts`, `src/lib/tracks.ts`, `src/components/player/`)는 남아 있지만 앱에 연결되어 있지 않습니다.

## 데이터

```
갤러리 목록.xlsx ──(scripts/import_xlsx.py)──▶ src/data/galleries.json
                           ▲
     scripts/geocode.mjs ──┘ src/data/places-cache.json (좌표·영업상태·사진)
```

0. **파이썬 준비** (3.14, 처음 한 번만)
   ```bash
   uv venv --python 3.14 .venv
   uv pip install -r scripts/requirements.txt
   ```
1. **엑셀 가져오기**: `.venv/bin/python -I scripts/import_xlsx.py ~/"Downloads/갤러리 목록.xlsx"`
   - '시트1의 사본' 기준으로 서울 갤러리만 가져오고, '시트3'에만 있는 서울 갤러리를 보충합니다(현재 215곳).
   - 엑셀의 동네 라벨은 지도용 10개 디스트릭트와 '서울 곳곳'으로 묶입니다(`AREA_OF`).
2. **좌표 / 폐업 확인** (Google Places API (New), `GOOGLE_MAPS_SERVER_KEY` 필요)
   ```bash
   node --env-file-if-exists=.env.local scripts/geocode.mjs     # 결과: places-cache.json
   .venv/bin/python -I scripts/import_xlsx.py                    # 반영
   ```
   - `CLOSED_PERMANENTLY`(폐업)로 나온 곳은 앱에서 자동으로 숨깁니다. `NOT_FOUND`는 직접 확인이 필요합니다.
   - 확인 전에는 디스트릭트나 구 중심 근처의 **근사 좌표**를 씁니다(지도에 '근사치' 표시).
3. **새로 생긴 갤러리 후보**: `node --env-file-if-exists=.env.local scripts/geocode.mjs --discover`
   → `scripts/out/new-candidates.csv` 를 검토한 뒤 엑셀에 추가하고 1번부터 다시 실행합니다.
4. 서울 지도: `node scripts/build-map.mjs` (KOSTAT 2013 구 경계, southkorea/seoul-maps)

## 소개 원고

- 지역 소개: `src/data/areas.ts` 의 `intro`
- 갤러리 해설: `src/data/stories.ts` (현재 14곳 초안). 원고가 없는 갤러리는 이름, 지역, 주소를 안내하는 기본 원고를 보여 줍니다.
- ⚠️ 원고는 초안입니다. 제출 전에 각 기관 공식 자료로 사실관계를 확인해 주세요.

## Google 키 설정

| 변수 | API | 제한 |
| --- | --- | --- |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Maps JavaScript API | HTTP 리퍼러 |
| `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` | (선택) 지도 스타일 Map ID | – |
| `GOOGLE_MAPS_SERVER_KEY` | Places API (New) | 서버 전용, 브라우저 노출 금지 |

## 컬러 시스템

`src/app/globals.css` 의 `[data-theme]`: 모란디, 마르케 블루(기본), 마르케 그레이. 각각 밝은 화면과 다크 화면이 있고, 컴포넌트는 `bg-surface`, `text-ink`, `bg-accent` 같은 의미 토큰만 씁니다.
