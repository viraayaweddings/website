/**
 * Read by Vinext at build time. `next` itself is not a dependency, so the
 * config is typed structurally rather than importing NextConfig from it.
 */
const nextConfig = {
  experimental: {
    serverActions: {
      /**
       * Vinext applies this to every multipart POST, route handlers included,
       * and defaults to 1MB: the admin's uploads were refused with a bare 413
       * long before MAX_UPLOAD_BYTES (worker/admin/media-config.ts) was
       * reached. Above that limit, to leave room for the multipart envelope and
       * let the panel's own message show; below Vercel's 4.5MB ceiling.
       */
      bodySizeLimit: "4.4mb",
    },
  },
};

export default nextConfig;
