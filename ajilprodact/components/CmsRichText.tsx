import Link from 'next/link';

export default function CmsRichText({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);
  const elements: React.ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;

  const flushList = (key: number) => {
    if (!list) return;
    const List = list.ordered ? 'ol' : 'ul';
    elements.push(
      <List
        key={`list-${key}`}
        className={`my-3 space-y-1 pr-6 ${list.ordered ? 'list-decimal' : 'list-disc'}`}
      >
        {list.items.map((item, index) => <li key={index}><InlineText text={item} /></li>)}
      </List>
    );
    list = null;
  };

  for (const [index, rawLine] of lines.entries()) {
    const line = rawLine.trim();
    const bullet = /^[-*]\s+(.+)$/.exec(line);
    const ordered = /^\d+[.)]\s+(.+)$/.exec(line);
    if (bullet || ordered) {
      const currentOrdered = Boolean(ordered);
      if (list && list.ordered !== currentOrdered) flushList(index);
      list ??= { ordered: currentOrdered, items: [] };
      list.items.push((bullet ?? ordered)?.[1] ?? '');
      continue;
    }
    flushList(index);
    if (!line) continue;

    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      const className = level === 1
        ? 'mt-6 text-2xl font-black text-coffee-900'
        : level === 2
          ? 'mt-5 text-xl font-bold text-coffee-900'
          : 'mt-4 text-lg font-bold text-coffee-900';
      elements.push(<h3 key={`heading-${index}`} className={className}><InlineText text={heading[2]} /></h3>);
    } else {
      elements.push(
        <p key={`paragraph-${index}`} className="my-2 leading-8">
          <InlineText text={line} />
        </p>
      );
    }
  }
  flushList(lines.length);
  return <div className="text-sm text-coffee-700">{elements}</div>;
}

function InlineText({ text }: { text: string }) {
  const tokens = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g);
  return tokens.map((token, index) => {
    if (token.startsWith('**') && token.endsWith('**')) {
      return <strong key={index}>{token.slice(2, -2)}</strong>;
    }
    if (token.startsWith('*') && token.endsWith('*')) {
      return <em key={index}>{token.slice(1, -1)}</em>;
    }
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
    if (link && isSafeLink(link[2])) {
      return <Link key={index} href={link[2]} className="font-bold text-gold-800 underline">{link[1]}</Link>;
    }
    return <span key={index}>{token}</span>;
  });
}

function isSafeLink(value: string): boolean {
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' || url.protocol === 'mailto:';
  } catch {
    return false;
  }
}
