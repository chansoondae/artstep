-- 추천 피드용 SQL 예시 (PostgreSQL). 표와 열 이름은 가정이므로 운영 DB에 맞게 바꿀 것
-- 설명: docs/feed-recommendation.md

-- ── 1. 표 ───────────────────────────────────────────
create table gallery_checks (
  user_id    bigint not null,
  gallery_id text   not null,
  checked_at timestamptz not null default now(),
  primary key (user_id, gallery_id)              -- '내 기록'을 바로 찾고, 두 번 체크되는 것도 막음
);
create index on gallery_checks (gallery_id, user_id);

create table show_checks (
  user_id    bigint not null,
  show_id    text   not null,
  gallery_id text   not null,
  checked_at timestamptz not null default now(),
  primary key (user_id, show_id)
);
create index on show_checks (gallery_id, show_id);

-- 카드가 화면에 나온 기록. 카드마다 한 줄로 합쳐 두어 표가 끝없이 커지지 않게
create table feed_impressions (
  user_id   bigint not null,
  item_id   text   not null,                     -- 갤러리 또는 전시 id
  passed    int    not null default 0,           -- 누르지 않고 지나간 횟수
  last_seen timestamptz not null default now(),
  action    text,                                -- check / want / hide
  primary key (user_id, item_id)
);

-- 미리 계산해 두는 표
create table gallery_stats (gallery_id text primary key, people int not null, pop real not null);
create table gallery_sim (
  gallery_id text not null, other_id text not null,
  score real not null, both_count int not null,
  primary key (gallery_id, other_id)
);

-- ── 2. 하루 한 번(또는 한 시간마다): 유사도 다시 계산 ──────
begin;
delete from gallery_stats;
insert into gallery_stats
select gallery_id, count(*), count(*)::real / (select count(distinct user_id) from gallery_checks)
from gallery_checks group by gallery_id;

delete from gallery_sim;
with w as (      -- 많이 체크한 사람일수록 한 쌍마다의 영향력을 줄임
  select user_id, 1 / log(2.0, 2 + count(*)) as w from gallery_checks group by user_id
), norm as (
  select c.gallery_id, sum(w.w) as n from gallery_checks c join w using (user_id) group by c.gallery_id
), pair as (     -- 두 갤러리를 모두 다녀간 사람 = 내적
  select a.gallery_id, b.gallery_id as other_id, sum(w.w) as dot, count(*) as both_count
  from gallery_checks a
  join gallery_checks b on b.user_id = a.user_id and b.gallery_id <> a.gallery_id
  join w on w.user_id = a.user_id
  group by 1, 2 having count(*) >= 3
), scored as (
  select p.gallery_id, p.other_id, p.both_count,
         p.dot / sqrt(x.n * y.n) * p.both_count / (p.both_count + 5.0) as score
  from pair p join norm x on x.gallery_id = p.gallery_id join norm y on y.gallery_id = p.other_id
), ranked as (
  select *, row_number() over (partition by gallery_id order by score desc) as r from scored
)
insert into gallery_sim select gallery_id, other_id, score, both_count from ranked where r <= 20;
commit;
-- 거리 구간별 평균을 빼는 보정은 좌표가 필요해 서버 코드(buildModel)에서 하는 편이 간단함

-- ── 3. 피드를 열 때 한 번: 내 기록 전부 ($1 = 내 user_id) ──────
select
  (select coalesce(json_agg(gallery_id order by checked_at), '[]') from gallery_checks where user_id = $1) as galleries,
  (select coalesce(json_agg(show_id), '[]') from show_checks where user_id = $1) as shows,
  (select coalesce(json_object_agg(item_id, json_build_object('passed', passed, 'action', action)), '{}')
     from feed_impressions
    where user_id = $1 and (action is not null or last_seen > now() - interval '14 days')) as impressions;

-- ── 4. (SQL 만으로 할 경우) 안 가 본 갤러리를 취향 + 인기로 정렬 ──────
with mine as (
  select gallery_id from gallery_checks where user_id = $1
), taste as (
  select s.other_id as gallery_id, sum(s.score * (1 - 0.7 * st.pop)) as t
  from mine m join gallery_sim s using (gallery_id) join gallery_stats st using (gallery_id)
  group by 1
)
select st.gallery_id,
       (0.55 * coalesce(t.t / nullif(max(t.t) over (), 0), 0) + 0.45 * st.pop / max(st.pop) over ())
         * power(0.75, least(coalesce(i.passed, 0), 4)) as score
from gallery_stats st
left join taste t using (gallery_id)
left join feed_impressions i on i.user_id = $1 and i.item_id = st.gallery_id and i.last_seen > now() - interval '14 days'
where not exists (select 1 from mine m where m.gallery_id = st.gallery_id)
  and not exists (select 1 from feed_impressions h where h.user_id = $1 and h.item_id = st.gallery_id and h.action = 'hide')
order by score desc
limit 60;

-- ── 5. 다녀온 갤러리에서 봤을 만한 전시: 그 갤러리에 간 사람 중 본 비율 ──────
select s.show_id, s.gallery_id, (count(*) + 1.0) / (st.people + 10) as seen_rate   -- 기록이 적을 때 튀지 않게 보정
from gallery_checks m
join show_checks s using (gallery_id)
join gallery_stats st using (gallery_id)
where m.user_id = $1
  and not exists (select 1 from show_checks x where x.user_id = $1 and x.show_id = s.show_id)
group by s.show_id, s.gallery_id, st.people
order by seen_rate desc
limit 40;

-- ── 6. 지나간 카드 기록: 카드마다 보내지 말고 모아서 한 번에 ($2 = 카드 id 배열) ──────
insert into feed_impressions (user_id, item_id, passed)
select $1, item, 1 from unnest($2::text[]) as item
on conflict (user_id, item_id) do update
  set passed = feed_impressions.passed + 1, last_seen = now();
