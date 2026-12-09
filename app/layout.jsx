import { legacyHomepage } from './legacy-home.js';

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <head dangerouslySetInnerHTML={{ __html: legacyHomepage.head }} />
      <body className={legacyHomepage.bodyClass}>{children}</body>
    </html>
  );
}
