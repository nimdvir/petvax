// Regenerate committed, same-origin assets after reviewing the numbered Cloudinary originals.
// Run from office/ with Node 22+ after npm ci. An optional folder supplies 1.svg ... 30.svg.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
import art from "../src/lib/animations.json" with { type: "json" };

const dir = new URL("../public/pet-art/", import.meta.url);
await mkdir(dir, { recursive: true });
const style = Array.from({ length:5 }, (_, k) => {
  const i=k+1;
  return ".f"+i+"{opacity:0;animation:p"+i+" 3.3s step-end infinite}"+
    "@keyframes p"+i+"{0%,100%{opacity:0}"+(i*100/6).toFixed(3)+"%{opacity:1}"+
    (i<5 ? ((i+1)*100/6).toFixed(3)+"%{opacity:0}" : "")+"}";
}).join("")+"@media(prefers-reduced-motion:reduce){.frame{animation:none}}";
const svg = body => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">'+body+'</svg>\n';

for (const [index, url] of art.pets.entries()) {
  const number = String(index+1).padStart(2, "0");
  if (!url.startsWith("https://res.cloudinary.com/dkndq6lyz/image/upload/") ||
      !url.includes("/petvax/"+number+"-")) throw Error("Unexpected source for "+number);
  const source = process.argv[2] ? await readFile(process.argv[2]+"/"+(index+1)+".svg","utf8")
    : await fetch(url,{redirect:"error"}).then(r=>{
        if(!r.ok) throw Error("Download failed for "+number);
        return r.text();
      });
  // Rebuild only the six embedded images. No source scripts, links or arbitrary markup.
  const frames = [...source.matchAll(/href="data:image\/jpeg;base64,([A-Za-z0-9+/=]+)"/g)];
  if (frames.length!==6 || !source.includes("3.3s step-end")) throw Error("Unexpected animation "+number);
  const images = await Promise.all(frames.map(async ([,data],i) => {
    const frame=sharp(Buffer.from(data,"base64"), {limitInputPixels: 640*480});
    const meta=await frame.metadata();
    if (meta.format !== "jpeg" || meta.width!==640 || meta.height!==480) throw Error("Invalid frame "+number);
    const encoded=await frame.resize(320,240).webp({quality:82,effort:5}).toBuffer();
    const cls=i ? ' class="frame f'+i+'"' : '';
    return '<image'+cls+' width="320" height="240" href="data:image/webp;base64,'+encoded.toString("base64")+'"/>';
  }));
  await writeFile(new URL(number+".svg",dir),svg('<style>'+style+'</style>'+images.join("\n")));
  await writeFile(new URL(number+"-still.svg",dir),svg(images[0]));
}
