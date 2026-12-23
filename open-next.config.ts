import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({
  // Default R2 incremental cache can be enabled later by binding NEXT_INC_CACHE_R2_BUCKET
});
