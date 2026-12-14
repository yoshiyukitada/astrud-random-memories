
const SEARCHES = [
  "Astrud Gilberto portrait",
  "Astrud Gilberto 1960s",
  "Astrud Gilberto singer",
  "Astrud Gilberto Stan Getz",
  "Getz au Go Go",
  "Astrud Gilberto bossa nova",
  "Stan Getz jazz",
  "1960s bossa nova jazz"
];

let photos = [];
let astrudPhotos = [];
let scene = [];

let searchIndex = 0;
let loading = false;
let sceneStart = 0;
let sceneDuration = 15000;

let sceneNumber = 0;
let layouts = [];
let canvasReady = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  imageMode(CENTER);
  rectMode(CORNER);
  background(10);
  fetchPhotos();
}

function draw() {
  background(12);

  if (scene.length === 0) {
    fill(220);
    textAlign(CENTER, CENTER);
    textSize(12);
    text("ASTRUD GILBERTO", width / 2, height / 2);

    if (!loading) fetchPhotos();
    return;
  }

  let elapsed = millis() - sceneStart;
  let progress = constrain(elapsed / sceneDuration, 0, 1);

  // Slow cinematic movement
  let smooth = progress * progress * (3 - 2 * progress);

  for (let i = 0; i < scene.length; i++) {
    drawCollageTile(scene[i], i, smooth);
  }

  // Change composition slowly
  if (elapsed > sceneDuration) {
    createScene();
  }

  // Minimal typography
  noStroke();
  fill(255, 180);
  textAlign(LEFT, TOP);
  textSize(10);
  text("ASTRUD GILBERTO", 22, 22);

  fill(255, 100);
  textSize(9);
  text("GETZ AU GO GO  /  1964", 22, 39);
}

// ----------------------------------
// PHOTO SEARCH
// ----------------------------------

async function fetchPhotos() {
  if (loading) return;

  loading = true;

  const query = SEARCHES[
    searchIndex % SEARCHES.length
  ];

  const isAstrud =
    query.toLowerCase().includes("astrud");

  searchIndex++;

  const url =
    "https://commons.wikimedia.org/w/api.php" +
    "?action=query" +
    "&generator=search" +
    "&gsrsearch=" + encodeURIComponent(query) +
    "&gsrnamespace=6" +
    "&gsrlimit=50" +
    "&prop=imageinfo" +
    "&iiprop=url|extmetadata" +
    "&iiurlwidth=1600" +
    "&format=json&origin=*";

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (data.query?.pages) {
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

        const photo = {
          title: page.title,
          url: imageURL,
          source: info.descriptionurl || "",
          license,
          artist: meta.Artist?.value || "",
          isAstrud
        };

        loadImage(
          imageURL,
          img => {
            if (img.width < 100 || img.height < 100) return;

            photo.img = img;
            photos.push(photo);

            if (isAstrud) {
              astrudPhotos.push(photo);
            }

            if (scene.length === 0) {
              createScene();
            }
          },
          () => {}
        );
      }
    }
  } catch (error) {
    console.log("Search error:", error);
  }

  loading = false;

  if (photos.length < 12 && searchIndex < SEARCHES.length * 3) {
    fetchPhotos();
  }
}

// ----------------------------------
// CREATE COLLAGE
// ----------------------------------

function createScene() {
  if (photos.length === 0) return;

  scene = [];

  // Main portrait: prioritize Astrud search results
  let mainPool = astrudPhotos.length > 0
    ? astrudPhotos
    : photos;

  let main = random(mainPool);

  scene.push({
    photo: main,
    role: "main"
  });

  // Additional photographs
  let count = floor(random(3, 6));

  for (let i = 0; i < count; i++) {
    let photo = random(photos);

    scene.push({
      photo,
      role: "detail"
    });
  }

  layouts = [];

  for (let i = 0; i < scene.length; i++) {
    layouts.push(makeLayout(i));
  }

  sceneStart = millis();
  sceneDuration = random(12000, 18000);
  sceneNumber++;

  // Continue collecting new photographs
  if (photos.length < 20 && !loading) {
    fetchPhotos();
  }
}

function makeLayout(index) {
  let vertical = height > width;

  if (index === 0) {
    if (vertical) {
      return {
        x: 0.50,
        y: 0.46,
        w: 0.83,
        h: 0.65,
        rotation: random(-0.015, 0.015)
      };
    }

    return {
      x: 0.43,
      y: 0.49,
      w: 0.63,
      h: 0.82,
      rotation: random(-0.015, 0.015)
    };
  }

  if (vertical) {
    let positions = [
      [0.19, 0.17, 0.35, 0.23],
      [0.81, 0.20, 0.30, 0.24],
      [0.17, 0.78, 0.34, 0.24],
      [0.83, 0.79, 0.30, 0.23],
      [0.50, 0.91, 0.36, 0.16]
    ];

    let pos = positions[(index - 1) % positions.length];

    return {
      x: pos[0],
      y: pos[1],
      w: pos[2],
      h: pos[3],
      rotation: random(-0.035, 0.035)
    };
  }

  let positions = [
    [0.85, 0.22, 0.25, 0.34],
    [0.85, 0.72, 0.25, 0.34],
    [0.12, 0.20, 0.22, 0.28],
    [0.13, 0.78, 0.24, 0.28],
    [0.50, 0.10, 0.30, 0.18]
  ];

  let pos = positions[(index - 1) % positions.length];

  return {
    x: pos[0],
    y: pos[1],
    w: pos[2],
    h: pos[3],
    rotation: random(-0.035, 0.035)
  };
}

// ----------------------------------
// DRAW FULL PHOTO WITHOUT CROPPING
// ----------------------------------

function drawCollageTile(item, index, progress) {
  let photo = item.photo;
  let img = photo.img;
  let layout = layouts[index];

  if (!img || !layout) return;

  let drift = sin(progress * PI) * 0.018;

  let x = (layout.x + drift) * width;
  let y = (layout.y - drift) * height;

  let w = layout.w * width;
  let h = layout.h * height;

  // Slow scale movement
  let zoom = index === 0
    ? lerp(1.0, 1.035, progress)
    : lerp(1.0, 1.018, progress);

  push();

  translate(x, y);
  rotate(layout.rotation);
  scale(zoom);

  // Photo background
  noStroke();
  fill(20);
  rectMode(CENTER);
  rect(0, 0, w, h);

  // Fit the entire photograph inside the panel
  let ratio = img.width / img.height;

  let drawW = w;
  let drawH = h;

  if (ratio > w / h) {
    drawH = w / ratio;
  } else {
    drawW = h * ratio;
  }

  // Keep original photograph visible
  image(img, 0, 0, drawW, drawH);

  // Fine border
  noFill();
  stroke(255, 65);
  strokeWeight(0.7);
  rect(0, 0, w, h);

  pop();
}

// ----------------------------------
// WINDOW
// ----------------------------------

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
