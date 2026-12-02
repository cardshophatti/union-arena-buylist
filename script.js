const API_URL = "https://script.google.com/macros/s/AKfycbz4ChOH5XsNeHLJXLWQoEzCdPuDzzzCvVcM8naU9jsP3YzEjwgCOUbh8rZ9yV0ds71j7g/exec";

const CACHE_KEY = "unionArenaCache";
const CACHE_TIME_KEY = "unionArenaCacheTime";

const CACHE_DURATION = 5 * 60 * 1000;


// =========================
// URLフィルター
// =========================

const urlParams = new URLSearchParams(window.location.search);
const filterCode = urlParams.get("filter");


// =========================
// 基本設定
// =========================

let allCards = [];

let currentTitle = "ALL";

let currentView = "card";

let currentPage = 1;

let currentSort = "title";

const CARDS_PER_PAGE = 100;


// =========================
// HTML要素
// =========================

const tableViewButton =
  document.getElementById("table-view-button");

const cardViewButton =
  document.getElementById("card-view-button");

const tableWrapper =
  document.querySelector(".table-wrapper");

const cardView =
  document.getElementById("card-view");

const searchInput =
  document.getElementById("search-input");

const sortSelect =
  document.getElementById("sort-select");

const titleSelect =
  document.getElementById("title-select");

const modal =
  document.getElementById("image-modal");

const modalImage =
  document.getElementById("modal-image");

const noticeToggle =
  document.getElementById("notice-toggle");

const noticeMore =
  document.getElementById("notice-more");


// =========================
// 初期表示
// =========================

cardViewButton.classList.add("active");
tableViewButton.classList.remove("active");

sortSelect.value = "title";


// =========================
// キャッシュ確認
// =========================

let isFetchingCards = false;
let lastFetchTime = 0;
let initialFilterPending = true;

// =========================
// カード表示
// =========================

function renderCards(cards) {

  currentPage = Math.min(currentPage, Math.max(1, Math.ceil(cards.length / CARDS_PER_PAGE)));
  const start =
    (currentPage - 1) * CARDS_PER_PAGE;

  const end =
    start + CARDS_PER_PAGE;

  const pagedCards =
    cards.slice(start, end);


  if (currentView === "table") {

    renderTable(pagedCards);

  } else {

    renderCardView(pagedCards);

  }


  renderPagination(cards);
}


// =========================
// リスト表示
// =========================

function escapeHtml(value) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function renderTable(cards) {

  tableWrapper.classList.remove("hidden");

  cardView.classList.add("hidden");

  const cardList =
    document.getElementById("card-list");

  cardList.innerHTML = "";


  cards.forEach(card => {

    const row =
      document.createElement("tr");


    row.innerHTML = `
      <td>${escapeHtml(card["タイトル"]) }</td>

      <td class="card-name">
        <span
          class="image-popup-trigger"
          data-image="${escapeHtml(card["画像URL"]) }"
        >
          ${escapeHtml(card["名前"]) }
        </span>
      </td>

      <td>${escapeHtml(card["型番"]) }</td>

      <td>${escapeHtml(card["レアリティ"]) }</td>

      <td class="price">
        ¥${Number(card["買取価格"]).toLocaleString()}
      </td>
    `;


    cardList.appendChild(row);

  });

}


// =========================
// 画像表示
// =========================

function renderCardView(cards) {

  tableWrapper.classList.add("hidden");

  cardView.classList.remove("hidden");

  cardView.innerHTML = "";


  cards.forEach(card => {

    const item =
      document.createElement("div");

    item.className = "card-item";


    item.innerHTML = `
      <img
        src="${escapeHtml(card["画像URL"]) }"
        class="card-item-image"
      >

      <div class="card-item-name">
        ${escapeHtml(card["名前"]) }
      </div>

      <div class="card-item-number">
        ${escapeHtml(card["型番"]) }
      </div>

      <div class="card-item-price">
        <span class="buy-label">買取</span>
        ¥${Number(card["買取価格"]).toLocaleString()}
      </div>
    `;


    cardView.appendChild(item);

  });

}


// =========================
// ページネーション
// =========================

function renderPagination(cards) {

  const totalPages =
    Math.ceil(cards.length / CARDS_PER_PAGE);

  const pagination =
    document.getElementById("pagination");

  pagination.innerHTML = "";


  if (totalPages <= 1) {
    return;
  }


  for (let i = 1; i <= totalPages; i++) {

    const button =
      document.createElement("button");

    button.textContent = i;

    button.className = "page-button";


    if (i === currentPage) {

      button.classList.add("active");

    }


    button.addEventListener("click", () => {

      currentPage = i;

      filterCards();

    });


    pagination.appendChild(button);

  }

}


// =========================
// タイトル選択
// =========================

function renderTitleSelect(cards) {

  const select =
    document.getElementById("title-select");

  select.innerHTML = "";


  const titles = [
    "ALL",
    ...new Set(
      cards.map(card => card["タイトル"])
    )
  ];


  // =========================
  // URLフィルター
  // =========================

  if (filterCode && initialFilterPending) {

    const normalizedFilter =
      normalizeFilter(filterCode);


    const matchedTitle =
      titles.find(title =>
        normalizeFilter(title)
          .includes(normalizedFilter)
      );


    if (matchedTitle) {

      currentTitle = matchedTitle;

    }

  }


  // =========================
  // プルダウン作成
  // =========================

  titles.forEach(title => {

    const option =
      document.createElement("option");


    option.value = title;


    option.textContent =
      title === "ALL"
        ? "すべてのタイトル"
        : title;


    select.appendChild(option);

  });


  // URLフィルターで決まったタイトルを選択
  initialFilterPending = false;
  if (!titles.includes(currentTitle)) currentTitle = "ALL";
  select.value = currentTitle;

}


// =========================
// カード絞り込み
// =========================

function filterCards() {

  const keyword =
    normalizeSearch(
      searchInput?.value || ""
    );


  const sortType =
    sortSelect
      ? sortSelect.value
      : currentSort;


  currentSort = sortType;


  let filteredCards =
    allCards.filter(card => {

      const title =
        normalizeSearch(card["タイトル"]);

      const name =
        normalizeSearch(card["名前"]);

      const cardNo =
        normalizeSearch(card["型番"]);


      const matchKeyword =
        title.includes(keyword) ||
        name.includes(keyword) ||
        cardNo.includes(keyword);


      const matchTitle =
        currentTitle === "ALL" ||
        card["タイトル"] === currentTitle;


      return matchKeyword && matchTitle;

    });


  // =========================
  // 価格が高い順
  // =========================

  if (sortType === "price-desc") {

    filteredCards.sort((a, b) => {

      return (
        Number(b["買取価格"]) -
        Number(a["買取価格"])
      );

    });

  }


  // =========================
  // 価格が安い順
  // =========================

  else if (sortType === "price-asc") {

    filteredCards.sort((a, b) => {

      return (
        Number(a["買取価格"]) -
        Number(b["買取価格"])
      );

    });

  }


  // タイトル順の場合は
  // スプレッドシートの順番を維持


  renderCards(filteredCards);

}


// =========================
// 検索
// =========================

searchInput.addEventListener("input", () => {

  currentPage = 1;

  filterCards();

});


// =========================
// 並び替え
// =========================

sortSelect.addEventListener("change", () => {

  currentPage = 1;

  filterCards();

});


// =========================
// 画像拡大
// =========================

document.addEventListener("click", (event) => {

  const trigger =
    event.target.closest(
      ".image-popup-trigger"
    );


  if (trigger) {

    const imageUrl =
      trigger.dataset.image;

    modalImage.src = imageUrl;

    modal.classList.remove("hidden");

    return;

  }


  if (event.target === modal) {

    modal.classList.add("hidden");

  }

});


// =========================
// 最終取得時間
// =========================

function updateFetchTime(timestamp) {

  const date =
    new Date(timestamp);


  const formatted =
    `${date.getFullYear()}/` +
    `${String(date.getMonth() + 1).padStart(2, "0")}/` +
    `${String(date.getDate()).padStart(2, "0")} ` +
    `${String(date.getHours()).padStart(2, "0")}:` +
    `${String(date.getMinutes()).padStart(2, "0")}`;


  document.getElementById("update-time")
    .textContent =
      `最終更新：${formatted}`;

}


// =========================
// データ取得
// =========================

function validateCards(data) {
  const fields = ["タイトル", "名前", "型番", "レアリティ", "買取価格", "画像URL"];
  if (!Array.isArray(data) || !data.length || !data.every(card =>
    card && typeof card === "object" && fields.every(key => Object.prototype.hasOwnProperty.call(card, key)))) {
    throw new Error("取得データが不正または空です");
  }
  const cards = data.filter(card => String(card["タイトル"] ?? "").trim() &&
    String(card["名前"] ?? "").trim() && String(card["買取価格"] ?? "").trim() !== "")
    .map(card => {
      const price = Number(String(card["買取価格"]).replace(/[,¥￥円\s]/g, ""));
      if (!Number.isFinite(price) || price < 0) throw new Error("買取価格が不正です");
      return {...card, "買取価格": price};
    });
  if (!cards.length) throw new Error("有効な商品がありません");
  return cards;
}

function showWarning(message) {
  const warning = document.getElementById("price-warning");
  warning.textContent = message;
  warning.hidden = !message;
}

function displayPrices(cards, timestamp) {
  allCards = cards;
  lastFetchTime = timestamp;
  document.getElementById("loading").classList.add("hidden");
  renderTitleSelect(allCards);
  filterCards();
  updateFetchTime(timestamp);
}

async function fetchCards(forceRefresh = false) {
  if (isFetchingCards) return;
  isFetchingCards = true;
  const loading = document.getElementById("loading");
  refreshPriceButton.disabled = true;
  refreshPriceButton.textContent = "🔄 更新中...";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(API_URL, {cache: "no-store", signal: controller.signal});
    if (!response.ok) throw new Error("HTTP " + response.status);
    const cards = validateCards(await response.json());
    const timestamp = Date.now();
    displayPrices(cards, timestamp);
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(cards));
      localStorage.setItem(CACHE_TIME_KEY, String(timestamp));
    } catch (error) { console.warn("キャッシュ保存失敗", error); }
    showWarning("");
    refreshPriceButton.textContent = "✅ 更新完了";
  } catch (error) {
    console.error("価格取得エラー", error);
    if (allCards.length && lastFetchTime) {
      showWarning("⚠️ 最新価格の取得に失敗しました。保存済みの価格を表示しています。現在の買取価格は店舗にご確認ください。");
    } else {
      loading.textContent = "価格データを取得できませんでした。再度更新してください。";
      loading.classList.remove("hidden");
    }
    refreshPriceButton.textContent = "⚠️ 更新失敗";
  } finally {
    clearTimeout(timer);
    isFetchingCards = false;
    refreshPriceButton.disabled = false;
    setTimeout(() => { if (!isFetchingCards) refreshPriceButton.textContent = "🔄 最新の買取価格に更新"; }, 2000);
  }
}

// =========================
// 注意事項
// =========================

let noticeOpen = false;


noticeToggle.addEventListener("click", () => {

  noticeOpen = !noticeOpen;


  if (noticeOpen) {

    noticeMore.classList.remove("hidden");

    noticeToggle.textContent =
      "▲ 閉じる";

  } else {

    noticeMore.classList.add("hidden");

    noticeToggle.textContent =
      "▼ 続きを見る";

  }

});


// =========================
// リスト表示ボタン
// =========================

tableViewButton.addEventListener("click", () => {

  currentView = "table";

  tableViewButton.classList.add("active");

  cardViewButton.classList.remove("active");

  filterCards();

});


// =========================
// 画像表示ボタン
// =========================

cardViewButton.addEventListener("click", () => {

  currentView = "card";

  cardViewButton.classList.add("active");

  tableViewButton.classList.remove("active");

  filterCards();

});


// =========================
// タイトル変更
// =========================

titleSelect.addEventListener("change", () => {

  currentTitle =
    titleSelect.value;

  currentPage = 1;

  filterCards();

});


// =========================
// 検索文字の正規化
// =========================

function normalizeSearch(text) {

  return String(text || "")
    .toLowerCase()
    .replace(/[-－ー‐-‒–—―／/＿_\s]/g, "");

}


// =========================
// URLフィルターの正規化
// =========================

function normalizeFilter(text) {

  return String(text || "")
    .toUpperCase()
    .replace(/[\[\]【】（）(){}「」『』\s_\-－ー‐-‒–—―／/]/g, "");

}


 // ========================================
 // 最新の買取価格に更新ボタン
 // ========================================

const refreshPriceButton =
  document.createElement("button");

refreshPriceButton.id = "refresh-price-button";
refreshPriceButton.type = "button";

refreshPriceButton.textContent =
  "🔄 最新の買取価格に更新";


refreshPriceButton.style.cssText = `
  display: block;
  margin: 6px 0;
  padding: 6px 10px;
  background: #f5f5f5;
  color: #666666;
  border: 1px solid #cccccc;
  border-radius: 4px;
  font-size: 12px;
  font-weight: normal;
  cursor: pointer;
  width: fit-content;
  max-width: 100%;
`;

refreshPriceButton.addEventListener(
  "click",
  () => fetchCards(true)
);

// 最終取得時刻の近くに配置
const updateTimeElement =
  document.getElementById("update-time");

if (updateTimeElement) {
  updateTimeElement.insertAdjacentElement(
    "afterend",
    refreshPriceButton
  );
}


// 通信障害時の警告欄
const priceWarning = document.createElement("div");
priceWarning.id = "price-warning";
priceWarning.setAttribute("role", "status");
priceWarning.style.cssText = "color:#9a3412;background:#fff7ed;padding:8px;margin:6px 0;font-size:13px;";
priceWarning.hidden = true;
refreshPriceButton.insertAdjacentElement("afterend", priceWarning);

// 初期読み込み（期限切れキャッシュも障害時に利用）
function initialize() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    const timestamp = Number(localStorage.getItem(CACHE_TIME_KEY));
    if (raw && Number.isFinite(timestamp) && timestamp > 0 && timestamp <= Date.now()) {
      const cards = validateCards(JSON.parse(raw));
      displayPrices(cards, timestamp);
      if (Date.now() - timestamp < CACHE_DURATION) return;
      showWarning("⚠️ 保存済みの価格を表示しています。最新価格を確認中です。");
    }
  } catch (error) { console.warn("キャッシュ読み込み失敗", error); }
  fetchCards();
}
initialize();
