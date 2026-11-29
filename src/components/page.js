(function () {
  // Shared shell for the secondary pages: title, subtitle and content body.
  FCRAFT.pageShell = function (options) {
    const page = options || {}

    return `<section class="page${page.className ? ' ' + page.className : ''}">
      <header class="page-head">
        <div class="page-heading">
          <h2>${page.title || ''}</h2>
          <p>${page.subtitle || ''}</p>
        </div>
        ${page.headRight ? `<div class="page-head-right">${page.headRight}</div>` : ''}
      </header>
      ${page.body || ''}
    </section>`
  }
})()
