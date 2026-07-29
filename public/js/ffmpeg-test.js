// TEMPORARY VERIFICATION FILE — Step 1 of client-side video editing migration.
// Not wired into the real app yet. Open the dashboard in a browser, open the
// browser console, and manually run: await testFfmpegWasmLoads()
async function testFfmpegWasmLoads() {
  const { FFmpeg } = FFmpegWASM;
  const { toBlobURL } = FFmpegUtil;
  const ffmpeg = new FFmpeg();
  ffmpeg.on("log", ({ message }) => console.log("[ffmpeg.wasm]", message));
  const baseURL = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd";
  await ffmpeg.load({
    coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
    wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm"),
  });
  console.log("ffmpeg.wasm loaded successfully:", ffmpeg.loaded);
  return ffmpeg.loaded;
}
