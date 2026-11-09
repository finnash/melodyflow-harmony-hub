import { test } from "node:test";
import { strictEqual } from "node:assert";
import { youtubeVideoId } from "./youtube";
test("YouTube and YouTube Music song links resolve the same video", () => {
  for (const link of ["https://youtu.be/JGwWNGJdvx8", "https://music.youtube.com/watch?v=JGwWNGJdvx8", "https://www.youtube.com/watch?v=JGwWNGJdvx8&t=20"]) {
    strictEqual(youtubeVideoId(link), "JGwWNGJdvx8");
  }
});
test("untrusted hosts and malformed YouTube IDs cannot become embeds", () => {
  for (const link of ["https://youtube.com.evil.test/watch?v=JGwWNGJdvx8", "javascript:alert(1)", "https://youtube.com/watch?v=bad", "https://user:pass@youtube.com/watch?v=JGwWNGJdvx8"]) strictEqual(youtubeVideoId(link), null);
});