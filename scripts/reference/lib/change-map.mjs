const CELL = 8;
const REACH = 3;

function loadImage(data) {
  const image = new Image();
  image.src = `data:image/png;base64,${data}`;
  return image.decode().then(() => image);
}

function readPixels(image, width, height) {
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d");
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, width, height);
}

function paintDiff(left, right, width, height, cell) {
  const out = new ImageData(width, height);
  const cols = Math.ceil(width / cell);
  const hit = new Uint8Array(cols * Math.ceil(height / cell));
  let different = 0;
  for (let index = 0; index < left.data.length; index += 4) {
    const same = [0, 1, 2, 3].every((offset) => left.data[index + offset] === right.data[index + offset]);
    const gray = Math.round(255 - (255 - left.data[index]) * 0.3);
    out.data.set(same ? [gray, gray, gray, 255] : [230, 30, 30, 255], index);
    if (same) continue;
    different += 1;
    const x = (index / 4) % width;
    const y = Math.floor(index / 4 / width);
    hit[Math.floor(y / cell) * cols + Math.floor(x / cell)] = 1;
  }
  return { out, hit, cols, different };
}

function clusterBoxes(hit, cols, cell, reach) {
  const rows = hit.length / cols;
  const seen = new Uint8Array(hit.length);
  const boxes = [];
  for (let start = 0; start < hit.length; start += 1) {
    if (!hit[start] || seen[start]) continue;
    const box = { left: cols, top: rows, right: 0, bottom: 0 };
    const stack = [start];
    seen[start] = 1;
    while (stack.length) {
      const at = stack.pop();
      const cx = at % cols;
      const cy = Math.floor(at / cols);
      Object.assign(box, { left: Math.min(box.left, cx), top: Math.min(box.top, cy), right: Math.max(box.right, cx), bottom: Math.max(box.bottom, cy) });
      for (let next = 0; next < (2 * reach + 1) ** 2; next += 1) {
        const nx = cx + (next % (2 * reach + 1)) - reach;
        const ny = cy + Math.floor(next / (2 * reach + 1)) - reach;
        const target = ny * cols + nx;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || !hit[target] || seen[target]) continue;
        seen[target] = 1;
        stack.push(target);
      }
    }
    boxes.push({ x: box.left * cell, y: box.top * cell, width: (box.right - box.left + 1) * cell, height: (box.bottom - box.top + 1) * cell });
  }
  return boxes;
}

async function encodePng(out, width, height) {
  const canvas = new OffscreenCanvas(width, height);
  canvas.getContext("2d").putImageData(out, 0, 0);
  const blob = await canvas.convertToBlob({ type: "image/png" });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(binary);
}

async function mapInBrowser([first, second, cell, reach]) {
  const [one, two] = await Promise.all([loadImage(first), loadImage(second)]);
  const width = Math.max(one.width, two.width);
  const height = Math.max(one.height, two.height);
  const painted = paintDiff(readPixels(one, width, height), readPixels(two, width, height), width, height, cell);
  const boxes = clusterBoxes(painted.hit, painted.cols, cell, reach);
  return { different: painted.different, total: width * height, boxes, png: await encodePng(painted.out, width, height) };
}

const SOURCE = [loadImage, readPixels, paintDiff, clusterBoxes, encodePng, mapInBrowser].map((fn) => fn.toString()).join("\n");

export async function changeMap(page, original, corrected) {
  if (!(await page.evaluate(() => typeof window.mapInBrowser === "function"))) await page.addScriptTag({ content: `${SOURCE}\nwindow.mapInBrowser = mapInBrowser;` });
  const result = await page.evaluate((args) => window.mapInBrowser(args), [original.toString("base64"), corrected.toString("base64"), CELL, REACH]);
  return { ...result, png: Buffer.from(result.png, "base64") };
}

export function pngSize(buffer) {
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}
// Compares two screenshots pixel by pixel in a browser canvas and returns a diff image with the boxes that changed.
