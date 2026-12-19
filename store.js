
const db = supabase.createClient(
  AIONGO_CONFIG.SUPABASE_URL,
  AIONGO_CONFIG.SUPABASE_PUBLISHABLE_KEY
);
const $ = id => document.getElementById(id);
let products = [];
let selectedCategory = "All";

const grid = document.getElementById("grid");

const featuredSection = document.createElement("section");
featuredSection.id = "featuredSection";
featuredSection.innerHTML = `
  <h2>Featured Products</h2>
  <p>Discover some of our latest picks.</p>
  <div id="featuredGrid"></div>
`;
grid.parentNode.insertBefore(featuredSection, grid);

const featuredGrid = document.getElementById("featuredGrid");

const dealsSection = document.createElement("section");
dealsSection.id = "dealsSection";
dealsSection.innerHTML = `
  <h2>Special Deals</h2>
  <p>Explore products selected for special offers.</p>
  <div id="dealsGrid"></div>
`;
grid.parentNode.insertBefore(dealsSection, grid);

const dealsGrid = document.getElementById("dealsGrid");

const categoryFilters = document.createElement("div");
categoryFilters.id = "categoryFilters";
grid.parentNode.insertBefore(categoryFilters, grid);

const detailsModal = document.createElement("div");
detailsModal.id = "productDetails";
detailsModal.innerHTML = `
  <div class="details-content">
    <button type="button" id="closeDetails" aria-label="Close">×</button>
    <div id="detailsBody"></div>
  </div>
`;
document.body.appendChild(detailsModal);

function safe(s = "") {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function safeUrl(value = "") {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol)
      ? url.href
      : "#";
  } catch {
    return "#";
  }
}

function productCard(p) {
  return `
    <article class="product">
      ${p.image_url
        ? `<img src="${safe(p.image_url)}" alt="${safe(p.name)}">`
        : ""}
      <h3>${safe(p.name)}</h3>
      <p>${safe(p.description || "")}</p>
      ${p.price != null
        ? `<b>GH₵ ${Number(p.price).toFixed(2)}</b>`
        : ""}
      <p>${safe(p.category)}</p>
      <button type="button" class="details-button"
        data-details="${safe(p.id)}">VIEW DETAILS</button>
      <a href="${safe(safeUrl(p.affiliate_url))}"
        target="_blank" rel="noopener">VIEW ON JUMIA</a>
    </article>
  `;
}

function showDetails(id) {
  const p = products.find(item => item.id === id);
  if (!p) return;

  const image = p.image_url
    ? `<img src="${safe(p.image_url)}" alt="${safe(p.name)}">`
    : "";

  $("detailsBody").innerHTML = `
    <div class="details-image">${image}</div>
    <div class="details-info">
      <small>AIONGO PRODUCT</small>
      <h2>${safe(p.name)}</h2>
      <p>${safe(p.description || "Discover this product on Jumia.")}</p>
      <p><strong>Category:</strong> ${safe(p.category)}</p>
      ${p.price != null
        ? `<h3>GH₵ ${Number(p.price).toFixed(2)}</h3>`
        : ""}
      <a class="details-buy"
        href="${safe(safeUrl(p.affiliate_url))}"
        target="_blank" rel="noopener">BUY ON JUMIA</a>
      <p class="details-note">
        Purchases are completed on Jumia. Check Jumia for current
        prices and availability.
      </p>
    </div>
  `;

  detailsModal.classList.add("open");
  document.body.classList.add("details-open");
}

function closeDetails() {
  detailsModal.classList.remove("open");
  document.body.classList.remove("details-open");
}

function connectDetails(container) {
  container.addEventListener("click", event => {
    const button = event.target.closest("[data-details]");
    if (button) showDetails(button.dataset.details);
  });
}

connectDetails(grid);
connectDetails(featuredGrid);
connectDetails(dealsGrid);

$("closeDetails").onclick = closeDetails;

detailsModal.addEventListener("click", event => {
  if (event.target === detailsModal) closeDetails();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeDetails();
});

function updateProductSEO() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": "AIONGO Online Shopping Store",
    "description": "Discover affordable products at AIONGO Ghana.",
    "url": "https://kyeishadrack335-max.github.io/Aiongo/",
    "itemListElement": products.map((p, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "item": {
        "@type": "Product",
        "name": p.name,
        "description": p.description || "",
        "image": p.image_url || undefined,
        "category": p.category || "",
        "offers": p.price != null ? {
          "@type": "Offer",
          "price": Number(p.price).toFixed(2),
          "priceCurrency": "GHS",
          "url": p.affiliate_url || "https://kyeishadrack335-max.github.io/Aiongo/",
          "availability": "https://schema.org/InStock"
        } : undefined
      }
    }))
  };

  let script = document.getElementById("aiongo-product-schema");

  if (!script) {
    script = document.createElement("script");
    script.id = "aiongo-product-schema";
    script.type = "application/ld+json";
    document.head.appendChild(script);
  }

  script.textContent = JSON.stringify(schema);
}

function drawFeatured() {
  const featured = products.slice(0, 3);

  featuredGrid.innerHTML = featured.length
    ? featured.map(productCard).join("")
    : "No featured products yet.";
}

function drawDeals() {
  const deals = products.filter(p => p.is_deal === true);

  dealsGrid.innerHTML = deals.length
    ? deals.map(productCard).join("")
    : "No special deals available right now.";
}

function drawCategories() {
  const categories = [
    "All",
    ...new Set(products.map(p => p.category).filter(Boolean))
  ];

  categoryFilters.innerHTML = categories.map(category => `
    <button
      class="category-button ${selectedCategory === category ? "active" : ""}"
      data-category="${safe(category)}">
      ${safe(category)}
    </button>
  `).join("");

  categoryFilters.querySelectorAll("button").forEach(button => {
    button.addEventListener("click", () => {
      selectedCategory = button.dataset.category;
      drawCategories();
      draw();
    });
  });
}

function draw() {
  const q = document.getElementById("search").value.toLowerCase();
  const sort = document.getElementById("sortProducts").value;

  let filtered = products.filter(p => {
    const matchesSearch =
      (p.name + " " + (p.description || "") + " " + p.category)
        .toLowerCase().includes(q);

    const matchesCategory =
      selectedCategory === "All" ||
      p.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  if (sort === "low") {
    filtered.sort((a, b) =>
      (a.price ?? Infinity) - (b.price ?? Infinity)
    );
  } else if (sort === "high") {
    filtered.sort((a, b) =>
      (b.price ?? -Infinity) - (a.price ?? -Infinity)
    );
  } else if (sort === "name") {
    filtered.sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  } else {
    filtered.sort((a, b) =>
      new Date(b.created_at) - new Date(a.created_at)
    );
  }

  grid.innerHTML = filtered.length
    ? filtered.map(productCard).join("")
    : "No products found yet.";
}

document.getElementById("search").oninput = draw;
document.getElementById("sortProducts").onchange = draw;

(async () => {
  grid.textContent = "Loading products...";
  featuredGrid.textContent = "Loading featured products...";
  dealsGrid.textContent = "Loading special deals...";

  const { data, error } = await db
    .from("products")
    .select("id,name,description,category,price,image_url,affiliate_url,created_at,is_deal")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    grid.textContent = "ERROR: " + error.message;
    featuredGrid.textContent = "Could not load featured products.";
    dealsGrid.textContent = "Could not load special deals.";
    return;
  }

  products = data || [];

updateProductSEO();

drawFeatured();
  drawDeals();
  drawCategories();
  draw();
})();


