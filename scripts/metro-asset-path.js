// Cloudflare Pages skips every folder named "node_modules" when it uploads a
// site, so fonts and images that Expo exports to assets/node_modules/... (the
// icon font, the Google fonts) would be missing on the website. This Metro
// asset plugin renames that part of the path, which changes both the URL the
// app asks for and the folder `expo export` writes the file to.
module.exports = function metroAssetPath(asset) {
  // Only on Cloudflare Pages builds (it sets CF_PAGES=1), or when asked with
  // FLAT_WEB_ASSETS=1, so the phone app and the dev server are untouched.
  const enabled = process.env.CF_PAGES === "1" || process.env.FLAT_WEB_ASSETS === "1";
  if (enabled && asset.httpServerLocation && asset.httpServerLocation.includes("node_modules")) {
    asset.httpServerLocation = asset.httpServerLocation.replace(/node_modules/g, "vendor_modules");
  }
  return asset;
};
