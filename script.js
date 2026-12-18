const search = document.getElementById('search');
const category = document.getElementById('category');
const cards = [...document.querySelectorAll('.product-card')];
const empty = document.getElementById('empty-message');
function filterProducts(){
  const term = search.value.trim().toLowerCase();
  const selected = category.value;
  let shown = 0;
  cards.forEach(card => {
    const matchesText = card.dataset.name.includes(term);
    const matchesCategory = selected === 'all' || card.dataset.category === selected;
    const visible = matchesText && matchesCategory;
    card.hidden = !visible;
    if(visible) shown++;
  });
  empty.hidden = shown !== 0;
}
search.addEventListener('input', filterProducts);
category.addEventListener('change', filterProducts);
