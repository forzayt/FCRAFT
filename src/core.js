// Shared namespace for the renderer's classic scripts.
// ES modules are avoided on purpose: module loading over file:// is blocked by
// Chromium's CORS rules, and this project has no bundler.
window.FCRAFT = {
  pages: {},
  components: {},
  icons: {}
}
