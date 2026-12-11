import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from "react";
import { CornerDownLeft, Search, X } from "lucide-react";
import ModalPortal from "./ModalPortal";

export type CommandItem = {
  id: string;
  label: string;
  hint?: string;
  group: string;
  keywords?: string;
  icon?: ReactNode;
  run: () => void;
};

type Lang = "fr" | "en" | "ar";

const labels = {
  fr: {
    title: "Recherche globale",
    placeholder: "Rechercher un module, un article, un équipement…",
    empty: "Aucun résultat",
    emptyHint: "Essayez un nom d’article, une référence, un code-barres ou un module.",
    navigate: "naviguer",
    select: "ouvrir",
    close: "fermer",
  },
  en: {
    title: "Global search",
    placeholder: "Search a module, product, equipment…",
    empty: "No results",
    emptyHint: "Try a product name, reference, barcode or module.",
    navigate: "navigate",
    select: "open",
    close: "close",
  },
  ar: {
    title: "البحث الشامل",
    placeholder: "ابحث عن وحدة أو صنف أو معدة…",
    empty: "لا توجد نتائج",
    emptyHint: "جرّب اسم صنف أو مرجعاً أو باركود أو وحدة.",
    navigate: "تنقّل",
    select: "فتح",
    close: "إغلاق",
  },
} as const;

function matches(item: CommandItem, query: string) {
  if (!query) return true;
  return [item.label, item.hint, item.keywords, item.group]
    .some((value) => String(value ?? "").toLocaleLowerCase().includes(query));
}

export default function GlobalSearch({
  open,
  onClose,
  items,
  lang,
}: {
  open: boolean;
  onClose: () => void;
  items: CommandItem[];
  lang: Lang;
}) {
  const copy = labels[lang];
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    const source = items.filter((item) => matches(item, normalized));
    const groups = new Map<string, CommandItem[]>();
    for (const item of source) {
      const rows = groups.get(item.group) ?? [];
      if (rows.length < 6) rows.push(item);
      groups.set(item.group, rows);
    }
    return Array.from(groups.values()).slice(0, 6).flat();
  }, [items, query]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActive(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const node = listRef.current?.querySelector<HTMLElement>('[data-active="true"]');
    node?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  if (!open) return null;

  const run = (item: CommandItem) => {
    onClose();
    item.run();
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((current) => (results.length ? (current + 1) % results.length : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) => (results.length ? (current - 1 + results.length) % results.length : 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const item = results[active];
      if (item) run(item);
    }
  };

  let previousGroup = "";

  return (
    <ModalPortal>
      <div className="command-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
        <section className="command-palette" role="dialog" aria-modal="true" aria-label={copy.title} dir={lang === "ar" ? "rtl" : "ltr"}>
          <div className="command-input-row">
            <Search size={18} aria-hidden="true" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={onKeyDown}
              placeholder={copy.placeholder}
              aria-label={copy.placeholder}
              role="combobox"
              aria-expanded="true"
              aria-controls="gsp-command-results"
              aria-activedescendant={results[active] ? `gsp-command-${results[active].id}` : undefined}
              autoComplete="off"
              spellCheck={false}
            />
            <button type="button" className="command-close" onClick={onClose} aria-label={copy.close}>
              <X size={17} />
            </button>
          </div>
          <div id="gsp-command-results" className="command-results" role="listbox" aria-label={copy.title} ref={listRef}>
            {results.length ? results.map((item, index) => {
              const groupChanged = item.group !== previousGroup;
              previousGroup = item.group;
              return (
                <div key={item.id} className="command-group">
                  {groupChanged && <div className="command-group-label">{item.group}</div>}
                  <button
                    type="button"
                    id={`gsp-command-${item.id}`}
                    role="option"
                    aria-selected={index === active}
                    data-active={index === active ? "true" : "false"}
                    className={"command-result " + (index === active ? "is-active" : "")}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => run(item)}
                  >
                    <span className="command-result-icon">{item.icon ?? <Search size={16} />}</span>
                    <span className="command-result-copy">
                      <b>{item.label}</b>
                      {item.hint && <small>{item.hint}</small>}
                    </span>
                    <CornerDownLeft size={14} className="command-result-enter" aria-hidden="true" />
                  </button>
                </div>
              );
            }) : (
              <div className="command-empty">
                <Search size={24} />
                <b>{copy.empty}</b>
                <span>{copy.emptyHint}</span>
              </div>
            )}
          </div>
          <footer className="command-footer">
            <span><kbd>↑</kbd><kbd>↓</kbd> {copy.navigate}</span>
            <span><kbd>↵</kbd> {copy.select}</span>
            <span><kbd>esc</kbd> {copy.close}</span>
          </footer>
        </section>
      </div>
    </ModalPortal>
  );
}
