(function () {
  // Shared shell for the secondary pages: title, subtitle and content body.
  FCRAFT.pageShell = function (options) {
    const page = options || {}

    return `<section class="page${page.className ? ' ' + page.className : ''}">
      <header class="page-head">
        <h2>${page.title || ''}</h2>
        <p>${page.subtitle || ''}</p>
      </header>
      ${page.body || ''}
    </section>`
  }
})()
