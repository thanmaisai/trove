/** Facts about a page for search engines and AI tools. Visitors do not see it, so it only repeats what the page says. */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      // Descriptions come from the database, and a "<" could end the script early
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}
