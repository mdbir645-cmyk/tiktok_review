/**
 * Works out the video_cover_timestamp_ms to send TikTok, translating the cover
 * point the user picked on the ORIGINAL timeline into a position on the final,
 * possibly trimmed/sped-up output.
 */
function computeCoverTimestampMs(post) {
  if (post.cover_timestamp_ms == null) return undefined;

  const trimStart = post.trim_start_ms || 0;
  const trimEnd = post.trim_end_ms || post.original_duration_ms || post.cover_timestamp_ms;
  const speed = post.speed && post.speed > 0 ? post.speed : 1;

  const clamped = Math.min(Math.max(post.cover_timestamp_ms, trimStart), trimEnd);
  const relativeMs = clamped - trimStart;
  return Math.round(relativeMs / speed);
}

module.exports = { computeCoverTimestampMs };
