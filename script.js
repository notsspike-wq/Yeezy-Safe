// MAIN TRACKER
const tracker = [
    { name: "Through The Wire", album: "The College Dropout" },
    { name: "Jesus Walks", album: "The College Dropout" },
    { name: "Flashing Lights", album: "Graduation" },
    { name: "Runaway", album: "My Beautiful Dark Twisted Fantasy" },
    { name: "Ghost Town", album: "ye" },
    { name: "Come to Life", album: "Donda" }
];

// CUSTOM BEST OF
const bestOf = [
    { name: "Come to Life", album: "Donda" },
    { name: "Runaway", album: "MBDTF" },
    { name: "Flashing Lights", album: "Graduation" }
];

// CUSTOM SPECIAL
const special = [
    { name: "Mama's Boyfriend", album: "Unreleased" },
    { name: "Never See Me Again", album: "Unreleased" },
    { name: "Chakras", album: "Yandhi" }
];

// DISPLAY SONGS
function displaySongs(element, songs) {
    document.getElementById(element).innerHTML =
        songs.map(song => `
            <div class="song">
                <strong>${song.name}</strong>
                <small>${song.album}</small>
            </div>
        `).join("");
}

displaySongs("trackerSongs", tracker);
displaySongs("bestSongs", bestOf);
displaySongs("specialSongs", special);

// SWITCH TABS
function showTab(tabName) {
    document.querySelectorAll(".tab").forEach(tab => {
        tab.classList.remove("active");
    });

    document.getElementById(tabName).classList.add("active");
}
