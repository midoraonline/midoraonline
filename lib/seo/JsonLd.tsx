type Props = { data: Record<string, unknown> | Record<string, unknown>[] };

/** schema.org JSON-LD; `<` is escaped so listing text can never close the script tag. */
export default function JsonLd({ data }: Props) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
