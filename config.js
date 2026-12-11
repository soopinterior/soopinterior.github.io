/* ============================================================
   ★ 사장님이 고치는 곳 ★  (이 아래 숫자·글자만 바꾸면 됩니다)
   ============================================================ */
const 설정 = {
  상호: "숲인테리어",
  전화번호: "010-6481-0856",           // 예: "010-1234-5678"  (비워 두면 화면에 안 나옵니다)
  접수주소: "https://script.google.com/macros/s/AKfycbyhsAt1mqTwQqu2w7kbe6Rwuk4WmPTAw28zvVZsny3yuUzIsW3Fyv0PMGDWvEA3XfpfUA/exec",           // 구글 시트 접수 주소. 비어 있으면 '시험 모드'라 문의가 저장되지 않습니다.
  보관기간: "상담 종료 후 1년",

  // 종목별 평당 공사비 (단위: 만원). [낮은 값, 높은 값]
  // 2026-12-10 사장님 확인. 단가가 바뀌면 여기 숫자만 고치면 됩니다.
  평당단가: {
    "카페·디저트":      [150, 250],
    "음식점":           [150, 250],
    "주점·바":          [160, 260],
    "스터디카페":       [180, 280],
    "미용실·네일":      [150, 230],
    "학원·교습소":      [100, 170],
    "사무실":           [80, 150],
    "병원·의원":        [200, 350],
    "판매점·매장":      [100, 180],
    "기타":             [120, 220]
  },

  // 현장 상태에 따라 평당 더해지는 금액 (단위: 만원). [낮은 값, 높은 값]
  현장상태추가: {
    "빈 점포 (뼈대만 있음)":      [0, 0],
    "기존 시설 일부 사용":        [-20, -10],
    "기존 시설 철거 필요":        [10, 20],
    "잘 모르겠음":                [0, 10]
  },

  // 작은 평수는 평당 단가가 올라갑니다. 이 평수 이하이면 아래 비율을 곱합니다.
  // 예) 카페·디저트: 10평 이하 150 × 1.2 = 평당 180만 원부터, 10평 초과 150만 원부터
  소형기준평수: 10,
  소형할증: 1.2,

  // ── 상세 견적서 (detail.html) ─────────────────────────────────
  // 공정별 비중(%). 합계 100. 분당 견적서의 공정 구성을 참고해 잡은 임시 값입니다.
  공정비중: [
    ["철거·폐기물",      "기존 시설 철거, 폐기물 반출",                6,  "철거"],
    ["목공사",           "벽체·천장 틀, 문틀, 몰딩",                   27, ""],
    ["전기·조명",        "배선, 분전반, 콘센트·스위치, 조명 설치",     22, ""],
    ["설비",             "급수·배수 배관",                             8,  ""],
    ["바닥",             "",                                           12, "바닥"],
    ["벽 마감",          "",                                           13, "벽"],
    ["천장 마감",        "",                                           7,  "천장"],
    ["준공 청소·기타",   "마감 청소, 보양, 운반",                      5,  ""]
  ],
  // 마감을 고르면 그 공정 금액에 곱해지는 비율 (1 = 기준). 임시 값입니다.
  마감선택: {
    "바닥": { "데코타일": 1, "포세린 타일": 1.6, "에폭시": 0.9, "카펫타일": 1.1 },
    "벽":   { "도장": 1, "인테리어 필름": 1.3, "타일": 1.7 },
    "천장": { "노출 천장 도장": 0.8, "석고보드 마감": 1, "텍스": 0.9 },
    "철거": { "철거 없음 (빈 점포)": 0.4, "일부 철거": 1, "전체 철거": 1.8 }
  },

  // 금액 아래에 보여 주는 안내
  포함안내: "철거·목공·전기·설비·도장·바닥·조명 등 기본 인테리어 공사",
  별도안내: "부가세, 간판, 주방기기·집기·가구, 냉난방기, 소방·전기 증설, 인허가 비용"
};
/* ============================ 여기까지 ============================ */

// 종목·평수로 평당 [낮은 값, 높은 값] (만원). 두 페이지가 같이 씁니다.
function 평당계산(종목, 평수, 상태) {
  let [lo, hi] = 설정.평당단가[종목];
  const 추가 = 설정.현장상태추가[상태] || [0, 0];
  lo += 추가[0]; hi += 추가[1];
  if (평수 <= 설정.소형기준평수) { lo *= 설정.소형할증; hi *= 설정.소형할증; }
  return [lo, hi];
}

// 만원 단위 숫자를 '1억 2,300만 원'처럼 적기
function 금액글자(만원) {
  const 억 = Math.floor(만원 / 10000), 나머지 = 만원 % 10000;
  let s = "";
  if (억) s += 억 + "억";
  if (나머지) s += (s ? " " : "") + 나머지.toLocaleString("ko-KR") + "만";
  return (s || "0") + " 원";
}

// 휴대폰에서 글자판이 올라와도 적는 칸이 가려지지 않게 함 (두 페이지가 같이 씁니다)
//  - 칸을 누르면 그 칸을 화면 위쪽으로 올림
//  - 적는 동안 아래 고정 단추 줄은 숨김
//  - 글자판의 '다음' 키를 누르면 다음 칸으로 이동
document.addEventListener("DOMContentLoaded", function () {
  const 손가락 = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;
  const 적는칸 = el => el && el.matches && el.matches("input:not([type=radio]):not([type=checkbox]):not(.hp), textarea, select");
  const 위로 = el => {
    const 묶음 = el.closest("fieldset, .f") || el, 머리 = document.querySelector(".top");
    const y = 묶음.getBoundingClientRect().top + window.scrollY - (머리 ? 머리.offsetHeight : 0) - 14;
    window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
  };
  let 대기 = 0;
  document.addEventListener("focusin", e => {
    if (!손가락 || !적는칸(e.target)) return;
    document.body.classList.add("typing");
    clearTimeout(대기);
    if (e.target.tagName !== "SELECT") 대기 = setTimeout(() => 위로(e.target), 350);   // 글자판이 다 올라온 뒤에 맞춤
  });
  document.addEventListener("focusout", () => setTimeout(() => {
    if (!적는칸(document.activeElement)) document.body.classList.remove("typing");
  }, 120));
  if (window.visualViewport) window.visualViewport.addEventListener("resize", () => {
    if (손가락 && 적는칸(document.activeElement) && document.activeElement.tagName !== "SELECT") { clearTimeout(대기); 대기 = setTimeout(() => 위로(document.activeElement), 120); }
  });
  // '다음' 키: data-go 에 적힌 칸으로 이동, 없으면 글자판 닫기
  document.querySelectorAll("input[data-go]").forEach(el => el.addEventListener("keydown", e => {
    if (e.key !== "Enter") return;
    e.preventDefault(); e.stopPropagation();
    const 다음 = el.dataset.go && document.getElementById(el.dataset.go);
    if (다음) 다음.focus(); else el.blur();
  }));
  const st = document.createElement("style");
  st.textContent = "body.typing .dock{display:none!important}";
  document.head.append(st);
});
