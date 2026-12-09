const origin = 'https://ctrl-up.ro';
const publicRoutes = new Set(['/', '/companies.html', '/candidates.html', '/approach.html', '/about.html', '/resources.html', '/contact.html']);

export function seoMetadata(mode) {
  return {
    name: 'ctrlup-static-seo',
    transformIndexHtml(html) {
      const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
      if (!canonical) return html;
      const path = new URL(canonical).pathname;
      const title = html.match(/<title>(.*?)<\/title>/)[1];
      const description = html.match(/name="description" content="([^"]+)"/)[1];
      const organization = {'@type':'Organization','@id':origin+'/#organization',name:'CTRL-UP',url:origin+'/',logo:origin+'/app-icon.png'};
      const graph = path === '/' ? [organization, {'@type':'WebSite',url:origin+'/',name:'CTRL-UP',publisher:{'@id':organization['@id']}}] : [
        {'@type':'BreadcrumbList',itemListElement:[
          {'@type':'ListItem',position:1,name:'Home',item:origin+'/'},
          {'@type':'ListItem',position:2,name:title.split(' | ')[0].replaceAll('&amp;', '&'),item:canonical}
        ]}
      ];
      if (path === '/companies.html') graph.push({'@type':'Service',serviceType:'Technical recruitment',areaServed:'Romania',provider:organization,url:canonical});
      const image = origin+'/social-preview.png';
      return html.replace('</head>', `
        ${mode !== 'production' || !publicRoutes.has(path) ? '<meta name="robots" content="noindex,follow">' : ''}
        <meta property="og:site_name" content="CTRL-UP"><meta property="og:image" content="${image}">
        <meta property="og:image:alt" content="CTRL-UP — Recruitment, reengineered.">
        <meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}">
        <meta name="twitter:description" content="${description}"><meta name="twitter:image" content="${image}">
        <link rel="apple-touch-icon" href="/app-icon.png">
        <script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':graph})}</script></head>`);
    },
    generateBundle() {
      if (mode !== 'production') this.emitFile({type:'asset',fileName:'robots.txt',source:'User-agent: *\nDisallow: /\n'});
    }
  };
}
