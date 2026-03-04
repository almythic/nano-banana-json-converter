/**
 * Schema parsers for the Nano Banana JSON Converter.
 *
 * Each parser takes a raw description string and returns a structured
 * JSON-ready object, populating the detection log along the way.
 */

import { has, first, resetDetLog, det } from "./utils.js";

// ─── Lookup tables ──────────────────────────────────────────────────

const HAIR_COLORS = [
  ["blonde", "golden blonde hair"],
  ["brunette", "dark brown hair"],
  ["redhead", "auburn hair"],
  ["black hair", "jet black hair"],
  ["white hair", "white hair"],
  ["silver hair", "silver hair"],
  ["gray hair", "grey hair"],
  ["brown hair", "chestnut brown hair"],
  ["red hair", "dark red hair"],
  ["platinum", "platinum blonde hair"],
  ["pink hair", "pastel pink hair"],
  ["blue hair", "electric blue hair"],
];

const HAIR_STYLES = [
  ["bun", "bun"],
  ["ponytail", "ponytail"],
  ["braids", "braids"],
  ["cornrow", "cornrows"],
  ["dreadlock", "dreadlocks"],
  ["afro", "afro"],
  ["mohawk", "mohawk"],
  ["shaved head", "buzz cut"],
  ["curtain bang", "curtain bangs"],
  ["blunt bang", "blunt bangs"],
  ["bang", "bangs"],
  ["pixie cut", "pixie cut"],
  ["bob cut", "bob cut"],
  ["long curly", "long curly"],
  ["curly hair", "curly"],
  ["wavy hair", "wavy"],
  ["straight hair", "straight"],
  ["short hair", "short"],
  ["long hair", "long"],
  ["bald", "bald"],
];

const EXPRESSIONS = [
  ["smiling", "warm smile"],
  ["laughing", "laughing"],
  ["angry", "intense angry expression"],
  ["serious", "serious stoic expression"],
  ["sad", "melancholic expression"],
  ["surprised", "surprised expression"],
  ["confident", "confident direct gaze"],
  ["mysterious", "mysterious enigmatic look"],
  ["tired", "tired weary expression"],
  ["neutral", "neutral expression"],
];

const POSES = [
  ["sitting", "seated, relaxed posture"],
  ["running", "running in motion"],
  ["standing", "standing upright"],
  ["walking", "walking forward"],
  ["leaning", "leaning casually against wall"],
  ["crouching", "crouching low"],
  ["looking over shoulder", "looking back over shoulder"],
  ["arms crossed", "arms folded, confident stance"],
  ["hands in pocket", "hands in pockets, casual stance"],
  ["lying down", "lying down, relaxed"],
];

const LOCATIONS = [
  ["coffee shop", "coffee shop"],
  ["cafe", "cozy café"],
  ["tokyo", "tokyo street"],
  ["new york", "new york city street"],
  ["paris", "paris boulevard"],
  ["london", "london alley"],
  ["forest", "dense forest"],
  ["wood", "misty woodland"],
  ["beach", "sandy beach"],
  ["ocean", "ocean shore"],
  ["sea", "sea shore"],
  ["mountain", "mountain landscape"],
  ["desert", "vast desert"],
  ["mars", "mars colony"],
  ["space", "outer space"],
  ["bedroom", "minimalist bedroom"],
  ["apartment", "urban apartment"],
  ["studio", "photography studio"],
  ["office", "modern office"],
  ["rooftop", "urban rooftop"],
  ["alley", "rain-soaked back alley"],
  ["street", "city street"],
  ["cyberpunk", "cyberpunk megacity"],
  ["castle", "medieval castle"],
  ["dungeon", "ancient dungeon"],
  ["library", "grand library"],
  ["train station", "train station"],
  ["garden", "lush garden"],
  ["field", "open field"],
  ["bar", "dimly lit bar"],
  ["restaurant", "restaurant"],
  ["market", "outdoor market"],
  ["gym", "gym"],
  ["underground", "underground tunnel"],
  ["subway", "subway station"],
  ["mall", "shopping mall"],
  ["stadium", "stadium"],
];

const STYLE_MAP = [
  ["cyberpunk", "cyberpunk"],
  ["steampunk", "steampunk"],
  ["vaporwave", "vaporwave"],
  ["synthwave", "synthwave"],
  ["noir", "noir"],
  ["minimalist", "minimalist"],
  ["gothic", "gothic"],
  ["baroque", "baroque"],
  ["retro", "retro_80s"],
  ["vintage", "retro_80s"],
  ["futuristic", "futuristic"],
  ["post-apocalyptic", "post_apocalyptic"],
  ["apocalypse", "post_apocalyptic"],
  ["dreamlike", "dreamcore"],
  ["surreal", "dreamcore"],
  ["ethereal", "ethereal"],
  ["weirdcore", "weirdcore"],
];

// ─── Internal helpers ───────────────────────────────────────────────

function parseSubject(t) {
  const traits = [];
  let subjectType = "person";

  if (has(t, "robot", "android", "mech")) {
    subjectType = "robot";
    traits.push("humanoid robot");
    det("type", "robot", true);
  } else if (has(t, "cyborg")) {
    subjectType = "cyborg";
    traits.push("cyborg hybrid");
    det("type", "cyborg", true);
  } else if (
    has(
      t,
      "cat", "dog", "wolf", "fox", "horse",
      "tiger", "lion", "bear", "bird", "rabbit", "owl"
    )
  ) {
    subjectType = "animal";
    const a = first(t, [
      ["cat", "cat"], ["dog", "dog"], ["wolf", "wolf"], ["fox", "fox"],
      ["horse", "horse"], ["tiger", "tiger"], ["lion", "lion"],
      ["bear", "bear"], ["bird", "bird"], ["rabbit", "rabbit"], ["owl", "owl"],
    ]);
    if (a) {
      traits.push(a);
      det("type", a, true);
    }
  }

  if (has(t, "woman", "girl", "female", "lady")) {
    traits.push("woman");
    det("gender", "female", true);
  } else if (has(t, "man", "guy", "male", "dude", "boy")) {
    traits.push("man");
    det("gender", "male", true);
  } else if (subjectType === "person") {
    traits.push("person");
    det("gender", "neutral (default)", false);
  }

  const ageM = t.match(/(\d{1,2})\s*(?:year|yr)s?\s*old/);
  if (ageM) {
    traits.push(ageM[1] + " years old");
    det("age", ageM[1], true);
  } else if (has(t, "elderly", "old man", "old woman")) {
    traits.push("elderly");
    det("age", "elderly", true);
  } else if (has(t, "young", "teen", "teenager")) {
    traits.push("young adult");
    det("age", "young", true);
  } else if (has(t, "child", "kid", "toddler", "baby")) {
    traits.push("child");
    det("age", "child", true);
  }

  const hColor = first(t, HAIR_COLORS);
  const hStyle = first(t, HAIR_STYLES);
  if (hColor || hStyle) {
    traits.push([hStyle, hColor].filter(Boolean).join(", "));
    det("hair", [hStyle, hColor].filter(Boolean).join(", "), true);
  } else {
    det("hair", "not specified (default)", false);
  }

  const expr = first(t, EXPRESSIONS);
  if (expr) {
    traits.push(expr);
    det("expression", expr, true);
  } else {
    traits.push("neutral expression");
    det("expression", "neutral (default)", false);
  }

  const pose = first(t, POSES);
  if (pose) {
    traits.push(pose);
    det("pose", pose, true);
  } else {
    traits.push("standing, natural pose");
    det("pose", "standing (default)", false);
  }

  const clothes = [];
  if (has(t, "denim jacket", "jean jacket")) { clothes.push("worn denim jacket"); det("clothing", "denim jacket", true); }
  if (has(t, "leather jacket"))              { clothes.push("black leather jacket"); det("clothing", "leather jacket", true); }
  if (has(t, "trench coat", "trenchcoat"))   { clothes.push("beige trench coat"); det("clothing", "trench coat", true); }
  if (has(t, "suit", "blazer"))              { clothes.push("tailored blazer"); det("clothing", "blazer", true); }
  if (has(t, "hoodie", "sweatshirt"))        { clothes.push("oversized hoodie"); det("clothing", "hoodie", true); }
  if (has(t, "t-shirt", "tshirt", "tee"))    { clothes.push("graphic t-shirt"); det("clothing", "t-shirt", true); }
  if (has(t, "dress"))                       { clothes.push("elegant dress"); det("clothing", "dress", true); }
  if (has(t, "kimono"))                      { clothes.push("traditional kimono"); det("clothing", "kimono", true); }
  if (has(t, "armor", "armour"))             { clothes.push("battle-worn armor"); det("clothing", "armor", true); }
  if (has(t, "robe"))                        { clothes.push("flowing robes"); det("clothing", "robes", true); }
  if (has(t, "uniform"))                     { clothes.push("military uniform"); det("clothing", "uniform", true); }
  if (clothes.length) traits.push(clothes.join(", "));

  return traits;
}

function parseMaterials(t) {
  const mats = [];
  if (has(t, "denim", "jean"))     mats.push("washed cotton denim");
  if (has(t, "leather"))           mats.push("smooth leather");
  if (has(t, "silk"))              mats.push("flowing silk");
  if (has(t, "velvet"))            mats.push("plush velvet");
  if (has(t, "wool", "knit"))      mats.push("textured wool");
  if (has(t, "lace"))              mats.push("delicate lace");
  if (has(t, "sequin", "glitter")) mats.push("reflective sequins");
  if (has(t, "latex"))             mats.push("glossy latex");

  if (!mats.length) {
    if (has(t, "suit", "blazer"))          mats.push("fine wool suiting");
    else if (has(t, "dress"))              mats.push("satin and chiffon");
    else if (has(t, "hoodie"))             mats.push("brushed cotton fleece");
    else if (has(t, "armor", "knight"))    mats.push("tempered steel and chainmail");
    else if (has(t, "kimono", "robe"))     mats.push("embroidered silk");
    else                                   mats.push("cotton and natural fibers");
  }

  const madeOutOf = mats.join(", ");
  if (mats.some((m) => m !== "cotton and natural fibers")) {
    det("materials", madeOutOf, true);
  } else {
    det("materials", "inferred (default)", false);
  }

  return madeOutOf;
}

function parseMeta(t) {
  let aspect = "16:9";
  if      (has(t, "9:16", "vertical story", "tiktok", "reels phone"))  { aspect = "9:16";  det("ratio", "9:16", true); }
  else if (has(t, "1:1", "square", "instagram square"))                { aspect = "1:1";   det("ratio", "1:1", true); }
  else if (has(t, "4:5", "portrait mode", "magazine portrait"))        { aspect = "4:5";   det("ratio", "4:5", true); }
  else if (has(t, "21:9", "ultra wide", "panoramic", "widescreen"))    { aspect = "21:9";  det("ratio", "21:9", true); }
  else if (has(t, "portrait", "fashion", "editorial", "cover"))        { aspect = "4:5";   det("ratio", "4:5 (inferred)", true); }
  else if (has(t, "cinematic", "movie", "film", "landscape"))          { aspect = "16:9";  det("ratio", "16:9 (inferred)", true); }
  else                                                                 {                   det("ratio", "16:9 (default)", false); }

  let quality = "ultra_photorealistic";
  if      (has(t, "anime", "manga", "cartoon", "animated"))        { quality = "anime_v6";           det("quality", "anime_v6", true); }
  else if (has(t, "3d render", "octane render", "cgi", "blender")) { quality = "3d_render_octane";   det("quality", "3d_render", true); }
  else if (has(t, "oil paint", "oil painting", "painted"))         { quality = "oil_painting";       det("quality", "oil_painting", true); }
  else if (has(t, "sketch", "pencil drawing", "hand drawn"))       { quality = "sketch";             det("quality", "sketch", true); }
  else if (has(t, "pixel art", "8-bit", "pixel"))                  { quality = "pixel_art";          det("quality", "pixel_art", true); }
  else if (has(t, "vector", "flat design", "illustration"))        { quality = "vector_illustration"; det("quality", "vector", true); }
  else                                                             {                                  det("quality", "photorealistic (default)", false); }

  const guidance = has(t, "exactly", "strictly", "precisely", "must be") ? 10 : 7.5;
  const steps = has(t, "detailed", "intricate", "hyper detailed", "complex") ? 60 : 40;

  return { aspect_ratio: aspect, quality, guidance_scale: guidance, steps, seed: 42 };
}

function parseScene(t) {
  const location = first(t, LOCATIONS) || "cinematic environment";
  if (first(t, LOCATIONS)) det("location", location, true);
  else det("location", "cinematic (default)", false);

  let time = "golden_hour";
  if      (has(t, "midnight", "deep night", "late night", "2am", "3am")) { time = "midnight";    det("time", "midnight", true); }
  else if (has(t, "blue hour", "dusk", "twilight"))                      { time = "blue_hour";   det("time", "blue hour", true); }
  else if (has(t, "sunrise", "dawn", "early morning"))                   { time = "sunrise";     det("time", "sunrise", true); }
  else if (has(t, "sunset", "sundown"))                                  { time = "sunset";      det("time", "sunset", true); }
  else if (has(t, "noon", "midday", "bright day"))                       { time = "high_noon";   det("time", "high noon", true); }
  else if (has(t, "night", "nighttime", "dark outside"))                 { time = "midnight";    det("time", "night→midnight", true); }
  else if (has(t, "morning"))                                            { time = "sunrise";     det("time", "morning→sunrise", true); }
  else if (has(t, "golden hour", "golden light"))                        { time = "golden_hour"; det("time", "golden hour", true); }
  else                                                                   {                       det("time", "golden hour (default)", false); }

  let weather = "clear_skies";
  if      (has(t, "rain", "rainy", "raining", "downpour", "wet", "soaked")) { weather = "rainy";    det("weather", "rainy", true); }
  else if (has(t, "snow", "snowy", "blizzard", "snowfall"))                 { weather = "snowing";  det("weather", "snowing", true); }
  else if (has(t, "fog", "foggy", "mist", "misty"))                         { weather = "foggy";    det("weather", "foggy", true); }
  else if (has(t, "storm", "stormy", "thunder", "lightning"))               { weather = "stormy";   det("weather", "stormy", true); }
  else if (has(t, "haze", "hazy", "smog"))                                  { weather = "hazy";     det("weather", "hazy", true); }
  else if (has(t, "overcast", "cloudy", "grey sky", "gray sky"))            { weather = "overcast"; det("weather", "overcast", true); }
  else                                                                      {                       det("weather", "clear (default)", false); }

  let lType = "natural_sunlight";
  if      (has(t, "neon light", "neon sign", "neon glow", "neon reflection")) { lType = "neon_lights";    det("light type", "neon", true); }
  else if (has(t, "direct flash", "flash photography", "strobe"))             { lType = "hard_flash";     det("light type", "flash", true); }
  else if (has(t, "studio light", "softbox"))                                 { lType = "studio_softbox"; det("light type", "softbox", true); }
  else if (has(t, "candle", "candlelight", "candlelit"))                      { lType = "candlelight";    det("light type", "candle", true); }
  else if (has(t, "fireplace", "campfire", "bonfire", "fire light"))          { lType = "firelight";      det("light type", "fire", true); }
  else if (has(t, "god ray", "sun ray", "volumetric light"))                  { lType = "god_rays";       det("light type", "god rays", true); }
  else if (has(t, "rembrandt"))                                               { lType = "rembrandt";      det("light type", "rembrandt", true); }
  else if (has(t, "bioluminescent", "glowing nature"))                        { lType = "bioluminescent"; det("light type", "bioluminescent", true); }
  else if (has(t, "cinematic", "dramatic", "moody"))                          { lType = "cinematic";      det("light type", "cinematic", true); }
  else                                                                        {                           det("light type", "natural (default)", false); }

  let lDir = "front_lit";
  if      (has(t, "backlit", "back-lit", "contre-jour", "back light"))     { lDir = "back_lit";   det("light dir", "backlit", true); }
  else if (has(t, "rim light", "rim lighting", "hair light"))              { lDir = "rim_light";  det("light dir", "rim light", true); }
  else if (has(t, "side lit", "side-lit", "side light", "window light"))   { lDir = "side_lit";   det("light dir", "side lit", true); }
  else if (has(t, "silhouette", "silhouetted"))                            { lDir = "silhouette"; det("light dir", "silhouette", true); }
  else if (has(t, "overhead", "top down", "from above light"))             { lDir = "top_down";   det("light dir", "top down", true); }
  else if (has(t, "under lit", "from below"))                              { lDir = "under_lit";  det("light dir", "under lit", true); }
  else if (has(t, "cinematic", "editorial", "fashion"))                    { lDir = "rim_light";  det("light dir", "rim (inferred)", true); }
  else                                                                     {                      det("light dir", "front (default)", false); }

  const bgEl = [];
  if (has(t, "cherry blossom", "sakura"))        bgEl.push("cherry blossom petals");
  if (has(t, "neon sign", "neon billboard"))     bgEl.push("glowing neon signs");
  if (has(t, "crowd", "people in background"))   bgEl.push("blurred crowd");
  if (has(t, "city light", "city skyline"))      bgEl.push("distant city lights");
  if (has(t, "bokeh"))                           bgEl.push("bokeh light orbs");
  if (has(t, "smoke", "fog machine"))            bgEl.push("atmospheric smoke");
  if (has(t, "puddle", "reflection on ground"))  bgEl.push("wet reflective ground");
  if (has(t, "flying car"))                      bgEl.push("flying cars");
  if (!bgEl.length) bgEl.push("softly blurred environment");

  return {
    location,
    time,
    weather,
    lighting: { type: lType, direction: lDir },
    background_elements: bgEl,
  };
}

function parseTechnical(t) {
  let cam = "Sony A7R IV";
  if      (has(t, "iphone", "phone camera", "shot on phone"))   { cam = "iPhone 15 Pro";   det("camera", "iPhone", true); }
  else if (has(t, "leica"))                                     { cam = "Leica M6";         det("camera", "Leica", true); }
  else if (has(t, "hasselblad"))                                { cam = "Hasselblad X2D";   det("camera", "Hasselblad", true); }
  else if (has(t, "canon"))                                     { cam = "Canon EOS R5";     det("camera", "Canon", true); }
  else if (has(t, "polaroid", "instant film"))                  { cam = "Polaroid Now";     det("camera", "Polaroid", true); }
  else if (has(t, "gopro", "action cam"))                       { cam = "GoPro Hero 12";    det("camera", "GoPro", true); }
  else if (has(t, "vintage", "analog", "film camera"))          { cam = "Leica M6";         det("camera", "Leica (vintage)", true); }
  else if (has(t, "fashion", "editorial", "luxury", "magazine")){ cam = "Hasselblad X2D";   det("camera", "Hasselblad (inferred)", true); }
  else                                                          {                           det("camera", "Sony A7R IV (default)", false); }

  let lens = "50mm";
  if      (has(t, "fisheye", "extreme wide distort"))                                      { lens = "fisheye_8mm"; det("lens", "fisheye", true); }
  else if (has(t, "ultra wide", "architecture", "establishing"))                           { lens = "16mm";        det("lens", "16mm", true); }
  else if (has(t, "street", "environmental", "wide angle", "cinematic", "35mm"))           { lens = "35mm";        det("lens", "35mm", true); }
  else if (has(t, "portrait lens", "85mm", "beauty shot", "headshot", "fashion"))          { lens = "85mm";        det("lens", "85mm", true); }
  else if (has(t, "telephoto", "compressed background", "200mm", "sports", "wildlife"))    { lens = "200mm";       det("lens", "200mm", true); }
  else if (has(t, "macro", "extreme close", "product detail"))                             { lens = "macro_100mm"; det("lens", "macro", true); }
  else                                                                                     {                      det("lens", "50mm (default)", false); }

  let ap = "f/2.8";
  if      (has(t, "bokeh", "blurry background", "shallow depth", "creamy background")) { ap = "f/1.4"; det("aperture", "f/1.4 bokeh", true); }
  else if (has(t, "sharp background", "landscape", "everything sharp", "deep focus"))  { ap = "f/8.0"; det("aperture", "f/8 deep focus", true); }
  else if (has(t, "headshot", "beauty", "portrait close"))                             { ap = "f/1.8"; det("aperture", "f/1.8 portrait", true); }
  else if (has(t, "product shot", "still life", "tabletop"))                           { ap = "f/5.6"; det("aperture", "f/5.6 product", true); }
  else                                                                                 {               det("aperture", "f/2.8 (default)", false); }

  let film = "Kodak Portra 400";
  if      (has(t, "cinestill", "tungsten light", "cinematic halo"))  { film = "CineStill 800T";        det("film", "CineStill 800T", true); }
  else if (has(t, "black and white", "b&w", "monochrome", "bw"))     { film = "Ilford HP5 Plus (B&W)"; det("film", "Ilford HP5 B&W", true); }
  else if (has(t, "kodak tri-x", "tri-x"))                           { film = "Kodak Tri-X 400 (B&W)"; det("film", "Tri-X", true); }
  else if (has(t, "velvia", "vivid color", "saturated nature"))      { film = "Fujifilm Velvia 50";    det("film", "Velvia 50", true); }
  else if (has(t, "fuji", "fujifilm", "soft tones", "pastel"))       { film = "Fujifilm Pro 400H";     det("film", "Fuji Pro 400H", true); }
  else if (has(t, "kodak gold", "nostalgic", "vintage grain"))       { film = "Kodak Gold 200";        det("film", "Kodak Gold 200", true); }
  else if (has(t, "warm tone", "golden skin", "portra"))             { film = "Kodak Portra 400";      det("film", "Portra 400", true); }
  else                                                               {                                 det("film", "Portra 400 (default)", false); }

  const iso = has(t, "grain", "grainy", "gritty", "film grain", "lo-fi", "noisy")
    ? "3200"
    : has(t, "clean", "crisp", "sharp", "studio", "product")
      ? "100"
      : has(t, "night", "dark", "low light", "midnight", "neon")
        ? "1600"
        : "400";

  const shutter = has(t, "light trail", "long exposure", "star trail", "motion blur")
    ? "long_exposure_bulb"
    : has(t, "running", "action", "sport", "frozen", "water drop")
      ? "1/1000"
      : "1/250";

  return {
    camera_model: cam,
    lens,
    aperture: ap,
    shutter_speed: shutter,
    iso,
    film_stock: film,
  };
}

function parseComposition(t) {
  let framing = "medium_shot";
  if      (has(t, "extreme close up", "macro shot", "eye close"))   { framing = "extreme_close_up";  det("framing", "extreme close", true); }
  else if (has(t, "close up", "closeup", "headshot", "face shot"))  { framing = "close_up";          det("framing", "close up", true); }
  else if (has(t, "full body", "full-body", "head to toe"))         { framing = "full_body";         det("framing", "full body", true); }
  else if (has(t, "wide shot", "establishing shot", "cityscape"))   { framing = "wide_shot";         det("framing", "wide shot", true); }
  else if (has(t, "extreme wide", "panoramic"))                     { framing = "extreme_wide_shot"; det("framing", "extreme wide", true); }
  else if (has(t, "waist up", "cowboy shot"))                       { framing = "cowboy_shot";       det("framing", "cowboy shot", true); }
  else                                                              {                                det("framing", "medium shot (default)", false); }

  let angle = "eye_level";
  if      (has(t, "bird's eye", "bird eye", "aerial view", "top down view")) { angle = "bird_eye_view"; det("angle", "bird eye", true); }
  else if (has(t, "worm's eye", "worm eye", "from below", "looking up at")) { angle = "worm_eye_view"; det("angle", "worm eye", true); }
  else if (has(t, "low angle", "ground level", "shot from low"))             { angle = "low_angle";     det("angle", "low angle", true); }
  else if (has(t, "high angle", "looking down at", "shot from high"))        { angle = "high_angle";    det("angle", "high angle", true); }
  else if (has(t, "dutch angle", "tilted camera"))                           { angle = "dutch_angle";   det("angle", "dutch angle", true); }
  else if (has(t, "drone", "drone shot"))                                    { angle = "drone_view";    det("angle", "drone view", true); }
  else if (has(t, "pov", "point of view", "first person view"))              { angle = "pov";           det("angle", "POV", true); }
  else if (has(t, "overhead"))                                               { angle = "overhead";      det("angle", "overhead", true); }
  else                                                                       {                          det("angle", "eye level (default)", false); }

  const focus = has(t, "focus on eye", "sharp eye")
    ? "eyes"
    : has(t, "focus on hand")
      ? "hands"
      : has(t, "everything sharp", "whole scene")
        ? "whole_scene"
        : has(t, "product", "object", "item")
          ? "foreground_object"
          : "face";

  return { framing, angle, focus_point: focus };
}

function parseColorRestriction(t, time, weather) {
  const pal = [];
  if (has(t, "warm", "warm tone", "warm light", "golden light")) pal.push("warm amber and golden tones");
  if (has(t, "cool", "cool tone", "cold", "icy"))                pal.push("cool blue and silver tones");
  if (has(t, "pastel"))                                          pal.push("soft pastel hues");
  if (has(t, "muted", "desaturated", "faded"))                   pal.push("muted desaturated tones");
  if (has(t, "vibrant", "vivid", "saturated", "colorful"))       pal.push("rich vibrant saturation");
  if (has(t, "earth tone", "earthy", "natural"))                 pal.push("warm earth tones — terracotta, sand, olive");

  if (has(t, "black and white", "b&w", "monochrome", "bw")) {
    det("color", "monochrome", true);
    return "strict monochrome — black, white, and grey tones only — no color";
  }
  if (has(t, "cyberpunk", "neon city", "synthwave", "vaporwave")) {
    det("color", "cyberpunk neon", true);
    return "electric cyan and magenta neon on near-black — no warm tones or pastels";
  }
  if (has(t, "sepia", "vintage photo", "old photo")) {
    det("color", "sepia", true);
    return "warm sepia and aged paper tones — no cool modern colors";
  }

  if (time === "golden_hour" || time === "sunset") pal.unshift("golden hour warmth — amber, orange, soft gold");
  if (time === "midnight")                         pal.unshift("deep night blues — dark navy and shadow");
  if (time === "blue_hour")                        pal.unshift("cool blue twilight and indigo shadows");
  if (time === "sunrise")                          pal.unshift("soft pink and golden dawn light");

  if (weather === "rainy")   pal.push("wet grey reflections and deep slate");
  if (weather === "snowing") pal.push("cold white and icy pale blue");
  if (weather === "foggy")   pal.push("muted foggy neutrals");

  if (!pal.length) pal.push("natural balanced cinematic tones");

  const excl = [];
  if (has(t, "warm") && !has(t, "cool"))                              excl.push("no cool blue cast");
  if (has(t, "cool") && !has(t, "warm"))                              excl.push("no warm orange cast");
  if (!has(t, "colorful") && !has(t, "vivid") && !has(t, "rainbow"))  excl.push("no rainbow oversaturation");

  det("color", pal[0], pal.length > 0);
  return pal.join(", ") + (excl.length ? " — " + excl.join(", ") : "");
}

function parseStyleModifiers(t) {
  const aesthetic = [];
  STYLE_MAP.forEach(([k, v]) => {
    if (has(t, k)) {
      aesthetic.push(v);
      det("aesthetic", v, true);
    }
  });
  if (!aesthetic.length) aesthetic.push("cinematic");

  let medium = "photography";
  if      (has(t, "anime", "manga"))          medium = "anime";
  else if (has(t, "oil paint"))               medium = "oil_painting";
  else if (has(t, "watercolor"))              medium = "watercolor";
  else if (has(t, "pencil sketch", "sketch")) medium = "pencil_sketch";
  else if (has(t, "3d render", "cgi"))        medium = "3d_render";
  else if (has(t, "concept art"))             medium = "concept_art";

  return { medium, aesthetic };
}

function parseNegativePrompt(t) {
  const neg = [
    "blur", "low quality", "distortion", "watermark", "bad hands",
    "extra fingers", "mutated limbs", "plastic skin", "oversaturated",
    "worst quality", "cropped", "ugly",
  ];
  if (has(t, "text", "sign")) neg.push("unreadable text");
  if (!has(t, "grain", "film grain")) neg.push("excessive grain");
  return neg;
}

// ─── Public schema parsers ──────────────────────────────────────────

export function parseB(raw) {
  resetDetLog();
  const t = raw.toLowerCase();

  const meta = parseMeta(t);
  const subject = parseSubject(t);
  const madeOutOf = parseMaterials(t);
  const scene = parseScene(t);
  const technical = parseTechnical(t);
  const composition = parseComposition(t);
  const colorRestriction = parseColorRestriction(t, scene.time, scene.weather);
  const style_modifiers = parseStyleModifiers(t);
  const negative_prompt = parseNegativePrompt(t);

  return {
    user_intent: raw,
    meta,
    subject,
    madeOutOf,
    scene,
    technical,
    composition,
    colorRestriction,
    style_modifiers,
    advanced: {
      negative_prompt,
      hdr_mode: true,
      magic_prompt_enhancer: false,
    },
  };
}

export function parseA(raw) {
  resetDetLog();
  const full = parseB(raw);

  return {
    label: "prompt-" + Date.now(),
    tags: full.style_modifiers.aesthetic,
    subject: full.subject,
    madeOutOf: full.madeOutOf,
    arrangement:
      full.composition.framing.replace(/_/g, " ") +
      ", " +
      full.composition.angle.replace(/_/g, " "),
    lighting:
      full.scene.lighting.type.replace(/_/g, " ") +
      ", " +
      full.scene.lighting.direction.replace(/_/g, " "),
    camera: {
      lens: full.technical.lens,
      aperture: full.technical.aperture,
    },
    colorRestriction: full.colorRestriction,
  };
}

export function parseC(raw) {
  resetDetLog();
  const full = parseB(raw);
  const t = raw.toLowerCase();
  const matParts = full.madeOutOf.split(",");

  return {
    style: {
      primary: full.meta.quality.replace(/_/g, " "),
      rendering_quality: full.meta.steps >= 60 ? "high-detail" : "high-resolution",
      lighting: full.scene.lighting.type.replace(/_/g, " "),
    },
    technical: {
      aperture: full.technical.aperture,
      depth_of_field: ["f/1.2", "f/1.4", "f/1.8"].includes(full.technical.aperture)
        ? "shallow"
        : ["f/8.0", "f/11", "f/16"].includes(full.technical.aperture)
          ? "deep"
          : "medium",
      exposure: "balanced",
    },
    materials: {
      primary: matParts[0]?.trim() || "natural material",
      secondary: matParts[1]?.trim() || "ambient texture",
      texture: has(t, "rough", "gritty", "texture")
        ? "rough"
        : has(t, "smooth", "polished", "glossy")
          ? "smooth"
          : "natural",
    },
    environment: {
      location: full.scene.location,
      time_of_day: full.scene.time.replace(/_/g, " "),
      weather: full.scene.weather.replace(/_/g, " "),
    },
    composition: {
      framing: full.composition.framing.replace(/_/g, " "),
      angle: full.composition.angle.replace(/_/g, " "),
      focus_subject: raw.split(",")[0]?.trim() || "main subject",
    },
    quality: {
      resolution: "4K",
      sharpness: full.technical.aperture === "f/1.4" ? "selective" : "crisp",
      post_processing: full.technical.film_stock.includes("B&W")
        ? "black and white grade"
        : "cinematic grading",
    },
  };
}
