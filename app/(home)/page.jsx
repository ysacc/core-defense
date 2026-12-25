import { legacyHomepage } from './legacy-home.js';

export const dynamic = 'force-static';

export default function HomePage() {
  return (
    <>
      <div dangerouslySetInnerHTML={{ __html: legacyHomepage.bodyHtml }} />
      {legacyHomepage.scripts.map((script) => (
        <script
          key={script.src}
          src={script.src}
          type={script.type}
          defer
        />
      ))}
    </>
  );
}
