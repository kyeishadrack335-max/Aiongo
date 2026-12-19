const db = supabase.createClient(
  AIONGO_CONFIG.SUPABASE_URL,
  AIONGO_CONFIG.SUPABASE_PUBLISHABLE_KEY
);

let products = [];
const grid = document.getElementById("grid");

function safe(s = "") {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function draw() {
  const q = document.getElementById("search").value.toLowerCase();

  const a = products.filter(p =>
    (p.name + " " + (p.description || "") + " " + p.category)
      .toLowerCase().includes(q)
  );

  grid.innerHTML = a.length
    ? a.map(p => `
      <article class="product">
        ${p.image_url ? `<img src="${safe(p.image_url)}" alt="${safe(p.name)}">` : ""}
        <h3>${safe(p.name)}</h3>
        <p>${safe(p.description || "")}</p>
        ${p.price != null ? `<b>GH₵ ${Number(p.price).toFixed(2)}</b>` : ""}
        <p>${safe(p.category)}</p>
        <a href="${safe(p.affiliate_url)}" target="_blank" rel="noopener">VIEW ON JUMIA</a>
      </article>
    `).join("")
    : "No products found yet.";
}

document.getElementById("search").oninput = draw;

(async () => {
  grid.textContent = "Loading products...";

  const { data, error } = await db
    .from("products")
    .select("id,name,description,category,price,image_url,affiliate_url,created_at")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    grid.textContent =
      "ERROR: " + error.message +
      " | Code: " + (error.code || "unknown");
    return;
  }

  products = data || [];
  draw();
})();
