// 앱 테마(CSS 변수)에서 색을 읽어 Google 지도 스타일을 만듭니다.
// 모란디/마르케 테마를 바꾸면 지도도 같은 결로 바뀝니다.
export function themedMapStyles(): google.maps.MapTypeStyle[] {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  const paper = v("--paper", "#ece7df");
  const surface = v("--surface", "#f7f4ef");
  const line = v("--line", "#ddd5ca");
  const stroke = v("--map-stroke", "#d2c9bc");
  const water = v("--map-water", "#d9ddd5");
  const ink2 = v("--ink-2", "#5f5953");
  const ink3 = v("--ink-3", "#79716a");
  const park = v("--map-park", "#dfdfcf");

  return [
    { elementType: "geometry", stylers: [{ color: paper }] },
    { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
    { elementType: "labels.text.fill", stylers: [{ color: ink3 }] },
    { elementType: "labels.text.stroke", stylers: [{ color: paper }, { weight: 3 }] },

    // 행정구역 경계는 아주 옅게
    { featureType: "administrative", elementType: "geometry.stroke", stylers: [{ color: stroke }, { weight: 0.6 }] },
    { featureType: "administrative.locality", elementType: "labels.text.fill", stylers: [{ color: ink2 }] },
    { featureType: "administrative.neighborhood", elementType: "labels.text.fill", stylers: [{ color: ink3 }] },

    // 건물·대지
    { featureType: "landscape.man_made", elementType: "geometry", stylers: [{ color: paper }] },
    { featureType: "landscape.man_made", elementType: "geometry.stroke", stylers: [{ color: line }] },
    { featureType: "landscape.natural", elementType: "geometry", stylers: [{ color: paper }] },

    // 상점·식당 등은 숨기고, 공원만 은은하게
    { featureType: "poi", stylers: [{ visibility: "off" }] },
    { featureType: "poi.park", stylers: [{ visibility: "on" }] },
    { featureType: "poi.park", elementType: "geometry", stylers: [{ color: park }] },
    { featureType: "poi.park", elementType: "labels", stylers: [{ visibility: "off" }] },

    // 도로
    { featureType: "road", elementType: "geometry.fill", stylers: [{ color: surface }] },
    { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: line }] },
    { featureType: "road", elementType: "labels.text.fill", stylers: [{ color: ink3 }] },
    { featureType: "road.highway", elementType: "geometry.fill", stylers: [{ color: surface }] },
    { featureType: "road.highway", elementType: "geometry.stroke", stylers: [{ color: stroke }] },
    { featureType: "road.local", elementType: "labels", stylers: [{ visibility: "simplified" }] },

    // 대중교통은 역 이름만
    { featureType: "transit.line", stylers: [{ visibility: "off" }] },
    { featureType: "transit.station", elementType: "labels.text.fill", stylers: [{ color: ink3 }] },

    // 물
    { featureType: "water", elementType: "geometry", stylers: [{ color: water }] },
    { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: ink3 }] },
  ];
}
