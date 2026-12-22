"""전시 상세 손질: 자동 추출이 틀린 것을 url 별로 덮어씀.
키: intro(문단 목록), lang, works(직접 지정), skip_works(작품 이미지 빼기)
"""
OVERRIDES: dict = {
    # 국제갤러리 이희준: 페이지 첫 글이 갤러리 소개라 소개 글은 비움 (작품 사진만)
    "https://www.kukjegallery.com/exhibitions/view?seq=299": {"intro": [], "lang": "ko"},
}
