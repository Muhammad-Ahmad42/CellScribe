function countInBrowser([first, second, masks]) {
  const load = async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    return image;
  };
  const read = (image) => {
    const canvas = new OffscreenCanvas(image.width, image.height);
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, image.width, image.height).data;
  };
  return Promise.all([load(first), load(second)]).then(([one, two]) => {
    if (one.width !== two.width || one.height !== two.height) return { sameSize: false, different: -1, total: 0 };
    const left = read(one);
    const right = read(two);
    const box = { left: one.width, top: one.height, right: 0, bottom: 0 };
    const maskAt = (x, y) => masks.find(({ box: [x0, y0, x1, y1] }) => x >= x0 && x < x1 && y >= y0 && y < y1);
    let different = 0;
    let masked = 0;
    for (let index = 0; index < left.length; index += 4) {
      const x = (index / 4) % one.width;
      const y = Math.floor(index / 4 / one.width);
      const mask = masks.length ? maskAt(x, y) : undefined;
      if (mask && !mask.tolerance) {
        masked += 1;
        continue;
      }
      const allowed = mask?.tolerance ?? 0;
      const same = [0, 1, 2].every((offset) => Math.abs(left[index + offset] - right[index + offset]) <= allowed);
      if (same) continue;
      different += 1;
      Object.assign(box, { left: Math.min(box.left, x), top: Math.min(box.top, y), right: Math.max(box.right, x), bottom: Math.max(box.bottom, y) });
    }
    return { sameSize: true, different, masked, total: left.length / 4 - masked, box: different ? box : null };
  });
}

export async function comparePng(page, first, second, masks = []) {
  if (first.equals(second)) return { sameSize: true, different: 0, masked: 0, total: null };
  return page.evaluate(countInBrowser, [first.toString("base64"), second.toString("base64"), masks]);
}
// Counts the pixels that differ between two PNG images in a browser canvas, leaving out or easing the recorded mask boxes.
