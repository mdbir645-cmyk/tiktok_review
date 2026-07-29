async function processVideoClientSide(file, editSettings, onProgress) {
  const { trimStartMs, trimEndMs, speed, filterPreset, textContent, textPosition, textColor, textSize } = editSettings;

  const hasTrim = trimStartMs > 0 || (trimEndMs !== null && trimEndMs !== undefined && trimEndMs !== "");
  const hasSpeed = speed && parseFloat(speed) !== 1;
  const hasFilter = filterPreset && filterPreset !== "NONE";
  const hasText = textContent && textContent.trim().length > 0;

  if (!hasTrim && !hasSpeed && !hasFilter && !hasText) {
    return file;
  }

  const { FFmpeg } = FFmpegWASM;
  const { fetchFile, toBlobURL } = FFmpegUtil;
  const ffmpeg = new FFmpeg();

  if (onProgress) {
    ffmpeg.on("progress", ({ progress }) => {
      onProgress(Math.round(progress * 100));
    });
  }

  ffmpeg.on("log", ({ message }) => console.log("[ffmpeg.wasm]", message));

  const baseURL = "/vendor/ffmpeg-core";
  await ffmpeg.load({
    coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
    wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm"),
    classWorkerURL: await toBlobURL("/vendor/ffmpeg/814.ffmpeg.js", "text/javascript"),
  });

  await ffmpeg.writeFile('input.mp4', await fetchFile(file));

  if (hasText) {
    await ffmpeg.writeFile('font.ttf', await fetchFile('/fonts/DejaVuSans-Bold.ttf'));
    await ffmpeg.writeFile('text.txt', textContent.trim());
  }

  let vFilters = [];
  let aFilters = [];

  if (hasTrim) {
    let startStr = `start=${trimStartMs / 1000}`;
    let endStr = trimEndMs ? `:end=${trimEndMs / 1000}` : "";
    vFilters.push(`trim=${startStr}${endStr}`, "setpts=PTS-STARTPTS");
    aFilters.push(`atrim=${startStr}${endStr}`, "asetpts=PTS-STARTPTS");
  }

  if (hasSpeed) {
    let spd = parseFloat(speed);
    vFilters.push(`setpts=(1/${spd})*PTS`);
    aFilters.push(`atempo=${spd}`);
  }

  if (hasFilter) {
    const FILTER_PRESETS = {
      VIVID: "eq=saturation=1.4:contrast=1.15",
      BW: "hue=s=0,eq=contrast=1.1",
      WARM: "eq=gamma_r=1.06:gamma_b=0.94",
      COOL: "eq=gamma_b=1.08:gamma_r=0.94",
      VINTAGE: "curves=preset=vintage,eq=saturation=0.85",
    };
    vFilters.push(FILTER_PRESETS[filterPreset]);
  }

  if (hasText) {
    let yPos = "h-text_h-80"; // BOTTOM
    if (textPosition === "TOP") yPos = "60";
    else if (textPosition === "CENTER") yPos = "(h-text_h)/2";

    vFilters.push(`drawtext=fontfile=font.ttf:textfile=text.txt:fontcolor=${textColor}:fontsize=${textSize}:x=(w-text_w)/2:y=${yPos}`);
  }

  let args = ["-i", "input.mp4"];

  if (vFilters.length > 0) {
    args.push("-vf", vFilters.join(","));
  }
  if (aFilters.length > 0) {
    args.push("-af", aFilters.join(","));
  }

  args.push("-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "output.mp4");

  await ffmpeg.exec(args);

  const data = await ffmpeg.readFile('output.mp4');
  return new Blob([data.buffer], { type: 'video/mp4' });
}
