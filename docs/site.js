// Shared by docs/index.html and its translations. The pages read the same without it.

// The strip of shots under the hero.
(function () {
  var colors = ["#4c9aff", "#f5a623", "#4c9aff", "#f5a623", "#7ed321", "#f5a623", "#4c9aff", "#f5a623", "#4c9aff", "#7ed321", "#4c9aff", "#f5a623"];
  var widths = [11, 7, 9, 4, 3, 12, 8, 3, 10, 4, 15, 14];
  var lane = document.getElementById("lane");
  for (var i = 0; i < colors.length; i++) {
    var piece = document.createElement("i");
    piece.style.flex = widths[i] + " 1 0";
    piece.style.background = colors[i];
    lane.appendChild(piece);
  }
})();

// The language switcher of the top bar. Without this script the list opens on keyboard focus,
// and the same languages are plain links in the footer.
(function () {
  document.documentElement.classList.add("js");
  var button = document.querySelector(".lang-btn");
  var list = document.getElementById("lang-list");
  if (!button || !list) return;
  function open(on) {
    list.classList.toggle("is-open", on);
    button.setAttribute("aria-expanded", on ? "true" : "false");
  }
  button.addEventListener("click", function () { open(!list.classList.contains("is-open")); });
  document.addEventListener("click", function (event) { if (!event.target.closest(".lang")) open(false); });
  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape" || !list.classList.contains("is-open")) return;
    open(false);
    button.focus();
  });
})();

// A language picked by hand is remembered: next time the main page opens it instead of
// going by the language of the browser (the script in the <head> of index.html reads this).
document.addEventListener("click", function (event) {
  var link = event.target.closest ? event.target.closest(".lang-list a, footer a[hreflang]") : null;
  if (!link) return;
  try {
    localStorage.setItem("mts.site.language", link.getAttribute("hreflang"));
  } catch (error) {}
});

// Point the button straight at the newest package; the release page is the fallback.
fetch("https://api.github.com/repos/it-beard/multitrack-switcher/releases/latest")
  .then(function (response) { return response.ok ? response.json() : null; })
  .then(function (release) {
    if (!release || !release.assets) return;
    var asset = release.assets.filter(function (a) { return /\.ccx$/i.test(a.name); })[0];
    if (asset) document.getElementById("download").href = asset.browser_download_url;
  })
  .catch(function () {});
