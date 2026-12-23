const $ = selector => document.querySelector(selector);

let category = "Unreleased";
let user = null;
let playlists = [];

const audio = $("#audio");

const hasConfig =
  window.SUPABASE_URL &&
  !window.SUPABASE_URL.startsWith("YOUR_") &&
  window.SUPABASE_ANON_KEY &&
  !window.SUPABASE_ANON_KEY.startsWith("YOUR_");

const db = hasConfig
  ? window.supabase.createClient(
      window.SUPABASE_URL,
      window.SUPABASE_ANON_KEY
    )
  : null;

// Prevent HTML injection in displayed data
function esc(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

// CATEGORY NAVIGATION
function renderTabs() {
  $("#tabs").innerHTML = window.CATEGORIES.map(cat => `
    <button class="${cat === category ? "active" : ""}"
      data-cat="${esc(cat)}">
      ${esc(cat)}
    </button>
  `).join("");

  $("#tabs").querySelectorAll("button").forEach(button => {
    button.onclick = () => {
      category = button.dataset.cat;
      render();
    };
  });
}

// FIND ALBUMS AND SONGS
function entries() {
  const list = window.CATALOG.filter(
    item => item.category === category
  );

  const query = $("#search").value.toLowerCase();

  return list.map(album => ({
    ...album,
    tracks: (album.tracks || []).filter(track =>
      (album.album + " " + track.title + " " + album.era)
        .toLowerCase()
        .includes(query)
    )
  })).filter(album =>
    !query ||
    album.tracks.length ||
    album.album.toLowerCase().includes(query)
  );
}

// DISPLAY DATABASE
function render() {
  renderTabs();

  $("#pageTitle").textContent = category;

  if (category === "Playlists") {
    renderPlaylists();
    return;
  }

  const list = entries();

  $("#count").textContent =
    list.reduce((total, album) => total + album.tracks.length, 0)
    + " tracks";

  if (!list.length) {
    $("#content").innerHTML =
      '<div class="empty">No catalogue entries yet. Add albums and songs in data.js.</div>';
    return;
  }

  const groups = {};

  list.forEach(album => {
    (groups[album.era || "Other"] ??= []).push(album);
  });

  $("#content").innerHTML = Object.entries(groups).map(
    ([era, albums]) => `
      <section class="era">
        <h2>${esc(era)}</h2>

        <div class="album-grid">
          ${albums.map(album => `
            <article class="album">
              <div class="album-head">
                <img class="cover"
                  src="${esc(album.cover || "")}"
                  onerror="this.style.visibility='hidden'"
                  alt="Album artwork">

                <div>
                  <h3>${esc(album.album)}</h3>
                  <small>${album.tracks.length} tracks</small>
                </div>
              </div>

              <div class="tracks">
                ${album.tracks.map((track, index) => `
                  <div class="track">
                    <span>${index + 1}</span>
                    <span>${esc(track.title)}</span>

                    <button class="play"
                      data-audio="${esc(track.audio || "")}"
                      data-title="${esc(track.title)}"
                      data-album="${esc(album.album)}"
                      data-cover="${esc(album.cover || "")}">
                      ▶
                    </button>
                  </div>
                `).join("")}
              </div>
            </article>
          `).join("")}
        </div>
      </section>
    `
  ).join("");

  $("#content").querySelectorAll(".play").forEach(button => {
    button.onclick = () => play(
      button.dataset.audio,
      button.dataset.title,
      button.dataset.album,
      button.dataset.cover
    );
  });
}

// MUSIC PLAYER
function play(url, title, album, cover) {
  if (!url) {
    alert("No playable audio URL is set for this track.");
    return;
  }

  audio.src = url;

  audio.play().catch(() => {
    alert("This audio URL could not be played.");
  });

  $("#nowTitle").textContent = title;
  $("#nowAlbum").textContent = album;
  $("#playerArt").src = cover || "";
}

// PLAYLISTS
function renderPlaylists() {
  $("#count").textContent = playlists.length + " playlists";

  $("#content").innerHTML = playlists.length
    ? `
      <div class="album-grid">
        ${playlists.map(playlist => `
          <article class="album">
            <div class="album-head">
              <div>
                <h3>${esc(playlist.name)}</h3>
                <small>${(playlist.items || []).length} saved tracks</small>
              </div>
            </div>
          </article>
        `).join("")}
      </div>
    `
    : '<div class="empty">Sign in and create your first playlist.</div>';
}

// CREATE PLAYLIST
$("#newPlaylist").onclick = () => {
  if (!user) {
    alert("Sign in to save playlists.");
    return;
  }

  $("#playlistDialog").showModal();
};

$("#savePlaylist").onclick = async () => {
  const name = $("#playlistName").value.trim();

  if (!name || !db || !user) return;

  const { error } = await db.from("playlists").insert({
    user_id: user.id,
    name: name,
    items: []
  });

  if (error) {
    alert(error.message);
    return;
  }

  $("#playlistDialog").close();
  $("#playlistName").value = "";

  await loadPlaylists();

  category = "Playlists";
  render();
};

// ACCOUNT BUTTON
$("#authBtn").onclick = async () => {
  if (user) {
    if (db) await db.auth.signOut();
    return;
  }

  $("#authDialog").showModal();
};

// SIGN IN AND SIGN UP
$("#signIn").onclick = () => auth("signin");
$("#signUp").onclick = () => auth("signup");

async function auth(mode) {
  if (!db) {
    $("#authMessage").textContent =
      "Configure Supabase in config.js first.";
    return;
  }

  const email = $("#email").value;
  const password = $("#password").value;

  const result = mode === "signup"
    ? await db.auth.signUp({ email, password })
    : await db.auth.signInWithPassword({ email, password });

  $("#authMessage").textContent = result.error
    ? result.error.message
    : mode === "signup"
      ? "Check your email to confirm your account."
      : "Signed in successfully.";

  if (!result.error && mode === "signin") {
    $("#authDialog").close();
  }
}

// LOAD SAVED PLAYLISTS
async function loadPlaylists() {
  if (!db || !user) return;

  const { data, error } = await db
    .from("playlists")
    .select("id,name,items")
    .order("created_at");

  if (!error) {
    playlists = data || [];
  }
}

// INITIALIZE WEBSITE
async function init() {
  if (db) {
    const { data } = await db.auth.getSession();

    user = data.session?.user || null;

    db.auth.onAuthStateChange(async (_event, session) => {
      user = session?.user || null;

      $("#userLabel").textContent =
        user ? user.email : "Not signed in";

      $("#authBtn").textContent =
        user ? "Sign out" : "Sign in";

      if (user) {
        await loadPlaylists();
      } else {
        playlists = [];
      }

      render();
    });

    if (user) {
      await loadPlaylists();
    }
  }

  $("#userLabel").textContent =
    user ? user.email : "Not signed in";

  $("#authBtn").textContent =
    user ? "Sign out" : "Sign in";

  render();
}

$("#search").addEventListener("input", render);

init();
