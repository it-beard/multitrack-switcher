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

// Point the button straight at the newest package; the release page is the fallback.
fetch("https://api.github.com/repos/it-beard/multitrack-switcher/releases/latest")
  .then(function (response) { return response.ok ? response.json() : null; })
  .then(function (release) {
    if (!release || !release.assets) return;
    var asset = release.assets.filter(function (a) { return /\.ccx$/i.test(a.name); })[0];
    if (asset) document.getElementById("download").href = asset.browser_download_url;
  })
  .catch(function () {});
