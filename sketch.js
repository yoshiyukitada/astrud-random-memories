
const SEARCHES = [
  "Astrud Gilberto portrait",
  "Astrud Gilberto 1960s",
  "Astrud Gilberto Getz au Go Go",
  "Astrud Gilberto Stan Getz",
  "Astrud Gilberto live performance",
  "Astrud Gilberto bossa nova",
  "Stan Getz Astrud Gilberto 1964",
  "Astrud Gilberto vintage"
];

let photos = [];
let current = null;
let loading = false;
let searchIndex = 0;
let photoIndex = 0;

let startTime = 0;
let duration = 10000;
let motion = {};

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  imageMode(CENTER);
  fetchPhotos();
}

function draw() {
  background(8);

  if (!current) {
    fill(230);
    textAlign(CENTER, CENTER);
    textSize(12);
    text("ASTRUD GILBERTO", width / 2, height / 2);
    return;
  }

  let t = constrain(
    (millis() - startTime) / duration,
    0, 1
  );

  let p = t * t * (3 - 2 * t);

  drawSlowPhoto(current, p);

  if (t >= 1) {
    changePhoto();
  }

  // Minimal typography
  fill(255, 200);
  noStroke();
  textAlign(LEFT, TOP);
  textSize(10);
  text("ASTRUD GILBERTO", 22, 24);

  fill(255, 130);
  textSize(9);
  text("GETZ AU GO GO  /  1964", 22, 42);
}

function drawSlowPhoto(item, p) {
  const img = item.img;

  let scale = lerp(
    motion.startScale,
    motion.endScale,
    p
  );

  let x = lerp(motion.x1, motion.x2, p);
  let y = lerp(motion.y1, motion.y2, p);

  let ratio = img.width / img.height;
  let screenRatio = width / height;

  let w, h;

  if (ratio > screenRatio) {
    h = height * scale;
    w = h * ratio;
  } else {
    w = width * scale;
    h = w / ratio;
  }

  push();
  translate(width / 2 + x, height / 2 + y);
  image(img, 0, 0, w, h);
  pop();

  // Soft cinematic darkening
  fill(0, 0, 0, 25);
  rect(0, 0, width, height);
}

function changePhoto() {
  if (photos.length === 0) {
    if (!loading) fetchPhotos();
    startTime = millis();
    return;
  }

  current = photos[photoIndex % photos.length];
  photoIndex++;

  startTime = millis();
  duration = random(8000, 12000);

  motion = {
    startScale: random(1.02, 1.10),
    endScale: random(1.12, 1.27),
    x1: random(-12, 12),
    x2: random(-35, 35),
    y1: random(-10, 10),
    y2: random(-25, 25)
  };

  if (photoIndex >= photos.length - 3) {
    fetchPhotos();
  }
}

async function fetchPhotos() {
  if (loading) return;

  loading = true;

  const query = SEARCHES[
    searchIndex % SEARCHES.length
  ];

  searchIndex++;

  const url =
    "https://commons.wikimedia.org/w/api.php" +
    "?action=query" +
    "&generator=search" +
    "&gsrsearch=" + encodeURIComponent(query) +
    "&gsrnamespace=6" +
    "&gsrlimit=40" +
    "&prop=imageinfo" +
    "&iiprop=url|extmetadata" +
    "&iiurlwidth=1600" +
    "&format=json&origin=*";

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (data.query && data.query.pages) {
      let pages = Object.values(data.query.pages);
      shuffle(pages, true);

      for (const page of pages) {
        const info = page.imageinfo?.[0];
        if (!info) continue;

        const meta = info.extmetadata || {};
        const license =
          meta.LicenseShortName?.value || "";

        if (!/Public domain|CC0|CC BY|CC BY-SA/i.test(license)) {
          continue;
        }

        const imageURL = info.thumburl || info.url;

        if (!imageURL) continue;

        if (photos.some(p => p.title === page.title)) {
          continue;
        }

        loadImage(
          imageURL,
          img => {
            photos.push({
              img,
              title: page.title,
              source: info.descriptionurl,
              license
            });

            if (!current) {
              changePhoto();
            }
          },
          () => {}
        );
      }
    }
  } catch (error) {
    console.log("Image search error:", error);
  }

  loading = false;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
