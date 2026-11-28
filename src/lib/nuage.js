export function nuageLink(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || !/^nuage(?:[0-9]+(?:-[a-z]+)?)?\.apps\.education\.fr$/.test(url.hostname) || url.username || url.password || url.port || !/^\/(?:index\.php\/)?s\/[a-zA-Z0-9_-]+\/?$/.test(url.pathname))
    throw Error('Utilisez un lien de partage Nuage de la forme https://nuage.apps.education.fr/s/…');
  return url.origin + url.pathname.replace(/\/$/, '');
}
