function inBrowser([shown, hidden, texts]) {
  const load = async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = new OffscreenCanvas(image.width, image.height);
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    return { width: image.width, height: image.height, data: context.getImageData(0, 0, image.width, image.height).data };
  };
  const linear = (value) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4);
  const luminance = ([red, green, blue]) => 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
  const ratio = (one, two) => (Math.max(one, two) + 0.05) / (Math.min(one, two) + 0.05);
  const at = (image, x, y) => [0, 1, 2].map((offset) => image.data[(y * image.width + x) * 4 + offset]);
  const measure = (front, back, { colour, box }) => {
    const text = luminance(colour.match(/[\d.]+/g).map(Number));
    const [left, top] = [Math.max(0, Math.floor(box.x)), Math.max(0, Math.floor(box.y))];
    const right = Math.min(front.width, Math.ceil(box.x + box.width));
    const bottom = Math.min(front.height, Math.ceil(box.y + box.height));
    const isGlyph = (x, y) => {
      const [one, two] = [at(front, x, y), at(back, x, y)];
      return one.some((value, index) => Math.abs(value - two[index]) > 24);
    };
    let worst = null;
    for (let y = top; y < bottom; y += 1) {
      for (let x = left; x < right; x += 1) {
        if (!isGlyph(x, y)) continue;
        for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const [nx, ny] = [x + dx, y + dy];
          if (nx < 0 || ny < 0 || nx >= back.width || ny >= back.height) continue;
          const found = ratio(text, luminance(at(back, nx, ny)));
          if (worst === null || found < worst) worst = found;
        }
      }
    }
    return worst;
  };
  return Promise.all([load(shown), load(hidden)]).then(([front, back]) => texts.map((text) => measure(front, back, text)));
}

export function glyphRatios(page, shown, hidden, texts) {
  return page.evaluate(inBrowser, [shown.toString("base64"), hidden.toString("base64"), texts]);
}
// The lowest contrast of each text against the pixels under and beside its glyphs, counted in a blank browser page.
