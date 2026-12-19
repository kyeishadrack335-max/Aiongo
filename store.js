
const db = supabase.createClient(
  AIONGO_CONFIG.SUPABASE_URL,
  AIONGO_CONFIG.SUPABASE_PUBLISHABLE_KEY
);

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

const categoryFilters = document.createElement("div");
categoryFilters.id = "categoryFilters";
grid.parentNode.insertBefore(categoryFilters, grid);

function safe(s = "") {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function productCard(p) {
  return `
    <article class="product">
      ${p.image_url ? `<img src="${safe(p.image_url)}" alt="${safe(p.name)}">` : ""}
      <h3>${safe(p.name)}</h3>
      <p>${safe(p.description || "")}</p>
      ${p.price != null ? `<b>GH₵ ${Number(p.price).toFixed(2)}</b>` : ""}
      <p>${safe(p.category)}</p>
      <a href="${safe(p.affiliate_url)}" target="_blank" rel="noopener">VIEW ON JUMIA</a>
    </article>
  `;
}

function drawFeatured() {
  const featured = products.slice(0, 3);

  featuredGrid.innerHTML = featured.length
    ? featured.map(productCard).join("")
    : "No featured products yet.";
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

  const filtered = products.filter(p => {
    const matchesSearch =
      (p.name + " " + (p.description || "") + " " + p.category)
        .toLowerCase().includes(q);

    const matchesCategory =
      selectedCategory === "All" ||
      p.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  grid.innerHTML = filtered.length
    ? filtered.map(productCard).join("")
    : "No products found yet.";
}

document.getElementById("search").oninput = draw;

(async () => {
  grid.textContent = "Loading products...";
  featuredGrid.textContent = "Loading featured products...";

  const { data, error } = await db
    .from("products")
    .select("id,name,description,category,price,image_url,affiliate_url,created_at")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    grid.textContent =
      "ERROR: " + error.message +
      " | Code: " + (error.code || "unknown");
    featuredGrid.textContent = "Could not load featured products.";
    return;
  }

  products = data || [];

  drawFeatured();
  drawCategories();
  draw();
})();
