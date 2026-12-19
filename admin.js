
const db = supabase.createClient(
  AIONGO_CONFIG.SUPABASE_URL,
  AIONGO_CONFIG.SUPABASE_PUBLISHABLE_KEY
);

const $ = id => document.getElementById(id);

let rows = [];
let user;

const say = message => $("msg").textContent = message;

function esc(s = "") {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

async function load() {
  say("Loading products...");

  const { data, error } = await db
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    say(error.message);
    return;
  }

  rows = data || [];

  $("items").innerHTML = rows.length
    ? rows.map(p => `
      <article class="admin-product">
        ${p.image_url
          ? `<img src="${esc(p.image_url)}" alt="${esc(p.name)}">`
          : ""}
        <div>
          <b>${esc(p.name)}</b>
          <p>${p.is_active ? "Visible" : "Hidden"}</p>
          <p>${p.is_deal ? "⭐ Special Deal" : "Regular Product"}</p>
          ${p.price != null
            ? `<p>GH₵ ${Number(p.price).toFixed(2)}</p>`
            : ""}
        </div>

        <button data-edit="${esc(p.id)}">Edit</button>

        <button data-hide="${esc(p.id)}">
          ${p.is_active ? "Hide" : "Show"}
        </button>

        <button data-del="${esc(p.id)}">Delete</button>
      </article>
    `).join("")
    : "No products added yet.";

  $("items").querySelectorAll("[data-edit]").forEach(button => {
    button.onclick = () => edit(button.dataset.edit);
  });

  $("items").querySelectorAll("[data-hide]").forEach(button => {
    button.onclick = async () => {
      const p = rows.find(x => x.id === button.dataset.hide);

      const { error } = await db
        .from("products")
        .update({ is_active: !p.is_active })
        .eq("id", p.id);

      if (error) say(error.message);
      else load();
    };
  });

  $("items").querySelectorAll("[data-del]").forEach(button => {
    button.onclick = async () => {
      if (!confirm("Delete this product?")) return;

      const { error } = await db
        .from("products")
        .delete()
        .eq("id", button.dataset.del);

      if (error) say(error.message);
      else load();
    };
  });

  say(`${rows.length} products found.`);
}

function edit(id) {
  const p = rows.find(x => x.id === id);

  if (!p) return;

  $("pid").value = p.id;

  ["name", "description", "category", "price"].forEach(key => {
    $(key).value = p[key] ?? "";
  });

  $("affiliate").value = p.affiliate_url;
  $("active").checked = p.is_active;
  $("deal").checked = p.is_deal === true;

  $("formtitle").textContent = "Edit Product";
  $("cancel").hidden = false;

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function reset() {
  $("productform").reset();
  $("pid").value = "";
  $("active").checked = true;
  $("deal").checked = false;
  $("formtitle").textContent = "Add a Product";
  $("cancel").hidden = true;
}

$("cancel").onclick = reset;

$("loginform").onsubmit = async e => {
  e.preventDefault();

  $("loginmsg").textContent = "Signing in...";

  const { data, error } = await db.auth.signInWithPassword({
    email: $("email").value,
    password: $("password").value
  });

  if (error) {
    $("loginmsg").textContent = error.message;
    return;
  }

  user = data.user;

  $("login").hidden = true;
  $("dash").hidden = false;

  load();
};

$("logout").onclick = async () => {
  await db.auth.signOut();
  location.reload();
};

$("productform").onsubmit = async e => {
  e.preventDefault();

  say("Saving product...");

  const id = $("pid").value;

  const payload = {
    name: $("name").value.trim(),
    description: $("description").value.trim(),
    category: $("category").value.trim(),
    price: $("price").value
      ? Number($("price").value)
      : null,
    affiliate_url: $("affiliate").value.trim(),
    is_active: $("active").checked,
    is_deal: $("deal").checked
  };

  const file = $("photo").files[0];

  if (file) {
    if (
      !file.type.startsWith("image/") ||
      file.size > 5 * 1024 * 1024
    ) {
      say("Choose an image under 5 MB.");
      return;
    }

    const ext = (file.name.split(".").pop() || "jpg")
      .replace(/[^a-z0-9]/gi, "");

    const path = user.id + "/" + crypto.randomUUID() + "." + ext;

    const { error: uploadError } = await db.storage
      .from("product-images")
      .upload(path, file, { contentType: file.type });

    if (uploadError) {
      say(uploadError.message);
      return;
    }

    payload.image_url = db.storage
      .from("product-images")
      .getPublicUrl(path).data.publicUrl;
  } else if (!id) {
    payload.image_url = null;
  }

  const result = id
    ? await db.from("products").update(payload).eq("id", id)
    : await db.from("products").insert(payload);

  if (result.error) {
    say(result.error.message);
    return;
  }

  say("Product saved successfully!");

  reset();
  await load();
};

(async () => {
  const { data, error } = await db.auth.getSession();

  if (error) {
    $("loginmsg").textContent = error.message;
    return;
  }

  if (data.session) {
    user = data.session.user;

    $("login").hidden = true;
    $("dash").hidden = false;

    load();
  }
})();
