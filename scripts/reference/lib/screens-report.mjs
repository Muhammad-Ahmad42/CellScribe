import { writeFileSync } from "node:fs";
import { join } from "node:path";

export function sideBySideAndDiff([reference, capture]) {
  const load = async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    return image;
  };
  const pixels = (image) => {
    const canvas = new OffscreenCanvas(image.width, image.height);
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, image.width, image.height);
  };
  const encode = async (canvas) => {
    const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: "image/png" })).arrayBuffer());
    return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
  };
  return Promise.all([load(reference), load(capture)]).then(async ([one, two]) => {
    const sheet = new OffscreenCanvas(one.width + two.width + 16, Math.max(one.height, two.height));
    const draw = sheet.getContext("2d");
    draw.fillStyle = "#808080";
    draw.fillRect(0, 0, sheet.width, sheet.height);
    draw.drawImage(one, 0, 0);
    draw.drawImage(two, one.width + 16, 0);
    const out = { sideBySide: await encode(sheet), diff: null };
    if (one.width !== two.width || one.height !== two.height) return out;
    const left = pixels(one);
    const right = pixels(two);
    for (let index = 0; index < left.data.length; index += 4) {
      const same = [0, 1, 2].every((offset) => left.data[index + offset] === right.data[index + offset]);
      const dim = [left.data[index] / 3, left.data[index + 1] / 3, left.data[index + 2] / 3, 255];
      left.data.set(same ? dim : [255, 0, 64, 255], index);
    }
    const canvas = new OffscreenCanvas(one.width, one.height);
    canvas.getContext("2d").putImageData(left, 0, 0);
    out.diff = await encode(canvas);
    return out;
  });
}

export async function writeImages(counter, dir, file, reference, capture) {
  const stem = file.replace(/\.png$/, "");
  writeFileSync(join(dir, `${stem}.build.png`), capture);
  writeFileSync(join(dir, `${stem}.reference.png`), reference);
  const images = await counter.evaluate(sideBySideAndDiff, [reference.toString("base64"), capture.toString("base64")]);
  writeFileSync(join(dir, `${stem}.side-by-side.png`), Buffer.from(images.sideBySide, "base64"));
  if (images.diff) writeFileSync(join(dir, `${stem}.diff.png`), Buffer.from(images.diff, "base64"));
}

export function resultsTable(results, against) {
  const rows = results.map((item) => {
    const share = item.sameSize ? `${(item.share * 100).toFixed(3)} %` : "size differs";
    const found = item.box ?? item.overlap?.box;
    const box = found ? `[${found.left}, ${found.top}, ${found.right}, ${found.bottom}]${item.box ? "" : " (overlap only)"}` : "none";
    return `| ${item.file} | ${item.failedStep ? "fail (step)" : item.pass ? "pass" : "fail"} | ${share} | ${box} | ${item.sameSize ? "yes" : `no (${item.builtSize} against ${item.referenceSize})`} | ${item.maskedShare} |`;
  });
  const head = `# Visual results against the ${against} set\n\n| Capture | Result | Share differing | Box of the differences | Size match | Masked share |\n| --- | --- | --- | --- | --- | --- |`;
  return `${head}\n${rows.join("\n")}\n`;
}

export function cropBoth([first, second]) {
  const load = async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    return image;
  };
  return Promise.all([load(first), load(second)]).then(async ([one, two]) => {
    const width = Math.min(one.width, two.width);
    const height = Math.min(one.height, two.height);
    const crop = async (image) => {
      const canvas = new OffscreenCanvas(width, height);
      canvas.getContext("2d").drawImage(image, 0, 0);
      const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: "image/png" })).arrayBuffer());
      return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
    };
    return [await crop(one), await crop(two)];
  });
}
// Writes the build, reference, side-by-side and diff images of a capture, the crop of two sizes and the results table.
