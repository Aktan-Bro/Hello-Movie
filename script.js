const adres = "https://api.themoviedb.org/3";
const kartinki = "https://image.tmdb.org/t/p/w500";

const shapka = document.getElementById("shapka");
const forma = document.getElementById("forma");
const pole = document.getElementById("pole");
const tabi = document.querySelectorAll(".tab");

const netRezultatov = document.getElementById("netRezultatov");
const rezultaty = document.getElementById("rezultaty");
const naideno = document.getElementById("naideno");
const spisok = document.getElementById("spisok");
const pokazano = document.getElementById("pokazano");
const knopkaNazad = document.getElementById("knopkaNazad");
const knopkaVpered = document.getElementById("knopkaVpered");

const kino = document.getElementById("kino");
const kinoKartinka = document.getElementById("kinoKartinka");
const kinoZaglushka = document.getElementById("kinoZaglushka");
const knopkaVernutsya = document.getElementById("knopkaVernutsya");
const chasti = document.getElementById("chasti");
const chastiKnopki = document.getElementById("chastiKnopki");

let zapros = "";
let tip = "movie";
let stranica = 1;
let vsego = 0;
let filmy = [];
let proshloeMesto = 0;
let nomerPoiska = 0;
let nomerChastei = 0;
const kesh = {};

function chistka(tekst) {
  return String(tekst)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function tmdb(put, parametry) {
  return fetch(`${adres}${put}?api_key=e5603679ff3710dc6c1c315f71b3e05a&${parametry}`);
}

function zaglushkaVnutri(nazvanie) {
  return `
    <svg viewBox="0 0 64 64" fill="none" stroke="#f5c518" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
      <rect x="8" y="12" width="48" height="40" rx="6"></rect>
      <path d="M27 23v18l15-9z"></path>
    </svg>
    <p class="zaglushka-nazvanie">${chistka(nazvanie)}</p>
    <p class="zaglushka-tekst">Poster not available</p>
  `;
}

function zaglushka(nazvanie) {
  return `<div class="zaglushka">${zaglushkaVnutri(nazvanie)}</div>`;
}

function sobrat(d, tipFilma) {
  let nazvanie = d.title;
  let data = d.release_date;
  let minuty = d.runtime;
  let rezhisser = "";

  if (tipFilma === "tv") {
    nazvanie = d.name;
    data = d.first_air_date;
    minuty = d.episode_run_time && d.episode_run_time[0];
    rezhisser = (d.created_by || []).map(function (c) {
      return c.name;
    }).join(", ");
  } else if (d.credits && d.credits.crew) {
    rezhisser = d.credits.crew.filter(function (c) {
      return c.job === "Director";
    }).map(function (c) {
      return c.name;
    }).join(", ");
  }

  let aktery = [];
  if (d.credits && d.credits.cast) {
    aktery = d.credits.cast.slice(0, 4).map(function (a) {
      return a.name;
    });
  }

  return {
    id: d.id,
    tip: tipFilma,
    nazvanie: nazvanie || "",
    god: data ? data.slice(0, 4) : "",
    plakat: d.poster_path ? kartinki + d.poster_path : "",
    zhanry: (d.genres || []).map(function (g) {
      return g.name;
    }),
    minuty: minuty || 0,
    reiting: d.vote_average ? d.vote_average.toFixed(1) : "",
    opisanie: d.overview || "",
    rezhisser: rezhisser,
    aktery: aktery,
    kollekciya: d.belongs_to_collection ? d.belongs_to_collection.id : 0
  };
}

async function podrobnosti(id, tipFilma) {
  const klyuch = tipFilma + id;
  if (kesh[klyuch]) {
    return kesh[klyuch];
  }

  const otvet = await tmdb(`/${tipFilma}/${id}`, "append_to_response=credits");
  const dannye = await otvet.json();
  const film = sobrat(dannye, tipFilma);
  kesh[klyuch] = film;
  return film;
}

async function iskat() {
  const moi = ++nomerPoiska;
  const tipSejchas = tip;
  document.body.style.cursor = "progress";

  try {
    const otvet = await tmdb(`/search/${tipSejchas}`, `query=${encodeURIComponent(zapros)}&page=${stranica}&include_adult=false`);

    if (otvet.status === 401) {
      pokazatNet("Invalid TMDb API key");
      return;
    }

    const dannye = await otvet.json();

    if (!dannye.results || dannye.results.length === 0) {
      pokazatNet();
      return;
    }

    const zaprosy = dannye.results.map(function (f) {
      return podrobnosti(f.id, tipSejchas);
    });
    const rezultat = await Promise.all(zaprosy);

    if (moi !== nomerPoiska) {
      return;
    }

    vsego = dannye.total_results;
    filmy = rezultat;
    pokazatFilmy();
  } catch (oshibka) {
    pokazatNet();
  } finally {
    document.body.style.cursor = "";
  }
}

function pokazatNet(soobshenie) {
  rezultaty.hidden = true;
  kino.hidden = true;
  netRezultatov.hidden = false;
  netRezultatov.textContent = soobshenie || `No results found for "${zapros}"`;
}

function pokazatFilmy() {
  let html = "";

  filmy.forEach(function (film) {
    let zhanr = film.zhanry.slice(0, 3).join(", ");
    if (film.minuty) {
      zhanr += (zhanr ? " · " : "") + film.minuty + " min";
    }

    let afisha = zaglushka(film.nazvanie);
    if (film.plakat) {
      afisha = `<img src="${chistka(film.plakat)}" alt="${chistka(film.nazvanie)}" loading="lazy">`;
    }

    let god = "";
    if (film.god) {
      god = `<span class="fil-god">${film.god}</span>`;
    }

    html += `
      <button class="fil" type="button" data-id="${film.id}" data-tip="${film.tip}">
        <div class="fil-afisha">
          ${afisha}
          ${god}
        </div>
        <p class="fil-nazvanie">${chistka(film.nazvanie)}</p>
        <p class="fil-zhanr">${chistka(zhanr)}</p>
        <p class="fil-reiting">TMDb: <span class="zvezda">★</span> <b>${film.reiting || "-"}</b></p>
      </button>
    `;
  });

  spisok.innerHTML = html;

  let slovo = "Movies";
  if (tip === "tv") {
    slovo = "TV Shows";
  }
  naideno.innerHTML = `Found <span>${vsego}</span> ${slovo}`;

  const s = (stranica - 1) * 20 + 1;
  let po = stranica * 20;
  if (po > vsego) {
    po = vsego;
  }
  pokazano.textContent = `Showing ${s} to ${po} of ${vsego} results`;

  knopkaNazad.disabled = stranica === 1;
  knopkaVpered.disabled = po >= vsego;

  netRezultatov.hidden = true;
  kino.hidden = true;
  rezultaty.hidden = false;
}

async function otkrytKino(id, tipFilma) {
  let film;

  document.body.style.cursor = "progress";
  try {
    film = await podrobnosti(id, tipFilma);
  } catch (oshibka) {
    return;
  } finally {
    document.body.style.cursor = "";
  }

  if (!film || !film.nazvanie) {
    return;
  }

  pokazatKino(film);
}

function pokazatKino(film) {
  if (kino.hidden) {
    proshloeMesto = window.scrollY;
  }

  if (film.plakat) {
    kinoKartinka.hidden = false;
    kinoKartinka.src = film.plakat;
    kinoKartinka.alt = film.nazvanie;
    kinoZaglushka.hidden = true;
  } else {
    pokazatZaglushkuKino(film.nazvanie);
  }

  document.getElementById("kinoGod").textContent = film.god;
  document.getElementById("kinoGod").hidden = film.god === "";
  document.getElementById("kinoNazvanie").textContent = film.nazvanie;
  document.getElementById("kinoOpisanie").textContent = film.opisanie;
  document.getElementById("kinoReiting").textContent = film.reiting || "-";
  document.getElementById("kinoRezhisser").textContent = film.rezhisser || "-";

  let zhanryHtml = "";
  film.zhanry.slice(0, 3).forEach(function (zhanr) {
    zhanryHtml += `<span class="zhanr">${chistka(zhanr)}</span>`;
  });
  if (film.minuty) {
    zhanryHtml += `<span class="zhanr vremya">${film.minuty} min</span>`;
  }
  document.getElementById("kinoZhanry").innerHTML = zhanryHtml;

  let akteryHtml = "-";
  if (film.aktery.length > 0) {
    akteryHtml = "";
    film.aktery.forEach(function (akter) {
      akteryHtml += `<div>${chistka(akter)}</div>`;
    });
  }
  document.getElementById("kinoAktery").innerHTML = akteryHtml;

  shapka.hidden = true;
  rezultaty.hidden = true;
  netRezultatov.hidden = true;
  kino.hidden = false;
  window.scrollTo(0, 0);

  zagruzitChasti(film);
}

function pokazatZaglushkuKino(nazvanie) {
  kinoKartinka.hidden = true;
  kinoZaglushka.innerHTML = zaglushkaVnutri(nazvanie);
  kinoZaglushka.hidden = false;
}

async function zagruzitChasti(film) {
  const moi = ++nomerChastei;
  chasti.hidden = true;
  chastiKnopki.innerHTML = "";

  if (!film.kollekciya) {
    return;
  }

  let spisokChastei = [];
  try {
    const otvet = await tmdb(`/collection/${film.kollekciya}`, "language=en-US");
    const dannye = await otvet.json();
    spisokChastei = dannye.parts || [];
  } catch (oshibka) {
    return;
  }

  if (moi !== nomerChastei || spisokChastei.length < 2) {
    return;
  }

  spisokChastei.sort(function (a, b) {
    return (a.release_date || "9999").localeCompare(b.release_date || "9999");
  });

  let html = "";
  spisokChastei.forEach(function (chast) {
    let klass = "chast";
    let zapret = "";
    if (chast.id === film.id) {
      klass += " aktivnaya";
      zapret = " disabled";
    }
    const god = chast.release_date ? ` (${chast.release_date.slice(0, 4)})` : "";
    html += `<button class="${klass}" type="button" data-id="${chast.id}"${zapret}>${chistka(chast.title)}${god}</button>`;
  });

  chastiKnopki.innerHTML = html;
  chasti.hidden = false;
}

function vernutsyaKRezultatam() {
  kino.hidden = true;
  shapka.hidden = false;
  rezultaty.hidden = false;
  window.scrollTo(0, proshloeMesto);
}

forma.addEventListener("submit", function (e) {
  e.preventDefault();

  const tekst = pole.value.trim();
  if (tekst === "") {
    return;
  }

  zapros = tekst;
  stranica = 1;
  iskat();
});

tabi.forEach(function (tab) {
  tab.addEventListener("click", function () {
    tabi.forEach(function (t) {
      t.classList.remove("aktivnyi");
    });
    tab.classList.add("aktivnyi");

    tip = tab.dataset.tip;

    if (zapros !== "") {
      stranica = 1;
      iskat();
    }
  });
});

spisok.addEventListener("error", function (e) {
  if (e.target.tagName === "IMG") {
    e.target.insertAdjacentHTML("afterend", zaglushka(e.target.alt));
    e.target.remove();
  }
}, true);

kinoKartinka.addEventListener("error", function () {
  pokazatZaglushkuKino(kinoKartinka.alt);
});

spisok.addEventListener("click", function (e) {
  const karta = e.target.closest(".fil");
  if (karta) {
    otkrytKino(karta.dataset.id, karta.dataset.tip);
  }
});

chastiKnopki.addEventListener("click", function (e) {
  const knopka = e.target.closest(".chast");
  if (knopka && !knopka.disabled) {
    otkrytKino(knopka.dataset.id, "movie");
  }
});

knopkaNazad.addEventListener("click", function () {
  if (stranica > 1) {
    stranica--;
    iskat();
    window.scrollTo(0, 0);
  }
});

knopkaVpered.addEventListener("click", function () {
  stranica++;
  iskat();
  window.scrollTo(0, 0);
});

knopkaVernutsya.addEventListener("click", vernutsyaKRezultatam);
