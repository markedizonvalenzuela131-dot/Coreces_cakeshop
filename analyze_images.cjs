const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

async function analyzeImage(filepath) {
  try {
    const image = sharp(filepath);
    const metadata = await image.metadata();

    // Get dominant colors by resizing to 10x10 and getting pixel data
    const { data, info } = await image
      .resize(20, 20)
      .raw()
      .toBuffer({ resolveWithObject: true });

    // Calculate average color
    let r = 0, g = 0, b = 0;
    const pixelCount = data.length / 3;
    for (let i = 0; i < data.length; i += 3) {
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
    }
    r = Math.round(r / pixelCount);
    g = Math.round(g / pixelCount);
    b = Math.round(b / pixelCount);

    // Get color histogram (simplified - count dominant color ranges)
    const colors = { red: 0, pink: 0, orange: 0, yellow: 0, green: 0, blue: 0, purple: 0, brown: 0, white: 0, black: 0, gray: 0 };
    for (let i = 0; i < data.length; i += 3) {
      const pr = data[i], pg = data[i + 1], pb = data[i + 2];
      const max = Math.max(pr, pg, pb);
      const min = Math.min(pr, pg, pb);
      const diff = max - min;

      if (diff < 30) {
        // Grayscale
        if (max > 200) colors.white++;
        else if (max < 50) colors.black++;
        else colors.gray++;
      } else if (pr > pg && pr > pb) {
        if (pr > 200 && pg > 100 && pg < 180) colors.pink++;
        else if (pr > 150 && pg < 100) colors.red++;
        else if (pr > 150 && pg > 80 && pg < 150) colors.orange++;
        else colors.brown++;
      } else if (pg > pr && pg > pb) {
        colors.green++;
      } else if (pb > pr && pb > pg) {
        colors.blue++;
      } else if (pr > 150 && pg > 100 && pb < 100) {
        colors.yellow++;
      } else if (pr > 100 && pg < 100 && pb > 100) {
        colors.purple++;
      }
    }

    // Find dominant color category
    const dominantCategory = Object.entries(colors).sort((a, b) => b[1] - a[1])[0][0];

    return {
      filename: path.basename(filepath),
      width: metadata.width,
      height: metadata.height,
      orientation: metadata.width > metadata.height ? 'landscape' : metadata.width < metadata.height ? 'portrait' : 'square',
      avgColor: { r, g, b },
      dominantColor: dominantCategory,
      colorCounts: colors
    };
  } catch (e) {
    return { filename: path.basename(filepath), error: e.message };
  }
}

async function main() {
  const dir = 'public/cakes/seasonal';
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.png') || f.endsWith('.jpg')).sort();

  console.log('Analyzing', files.length, 'images...\n');

  for (const file of files) {
    const result = await analyzeImage(path.join(dir, file));
    if (result.error) {
      console.log(`${result.filename}: ERROR - ${result.error}`);
    } else {
      console.log(`${result.filename}: ${result.width}x${result.height} (${result.orientation})`);
      console.log(`  Avg RGB: (${result.avgColor.r}, ${result.avgColor.g}, ${result.avgColor.b})`);
      console.log(`  Dominant: ${result.dominantColor}`);
      console.log(`  Color distribution:`, JSON.stringify(result.colorCounts));
      console.log('');
    }
  }
}

main().catch(console.error);