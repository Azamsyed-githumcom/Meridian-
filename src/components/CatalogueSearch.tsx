import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type Ref } from "react";
import { Link } from "react-router-dom";
import { SearchIcon, ArrowRight, CloseIcon } from "@/components/Icons.js";
import {
  catalogueCategoryBySlug,
  cataloguePartMatchesSearch,
  loadCatalogue,
  type CataloguePart,
} from "@/utils/catalogue.js";

type CatalogueSearchProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  parts?: CataloguePart[] | null;
  categorySlug?: string;
  placeholder?: string;
  ariaLabel?: string;
  variant?: "listing" | "header" | "mobile";
  className?: string;
  formClassName?: string;
  formId?: string;
  inputRef?: Ref<HTMLInputElement>;
  onClose?: () => void;
};

const SUGGESTION_LIMIT = 8;

export function CatalogueSearch({
  value,
  onChange,
  onSubmit,
  parts,
  categorySlug,
  placeholder = "Search part number, name, manufacturer or model",
  ariaLabel = "Search products",
  variant = "listing",
  className = "",
  formClassName = "",
  formId,
  inputRef,
  onClose,
}: CatalogueSearchProps) {
  const [loadedParts, setLoadedParts] = useState<CataloguePart[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [focused, setFocused] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputId = useId();

  useEffect(() => {
    if (parts || loadedParts || !value.trim()) return;
    let active = true;
    loadCatalogue()
      .then((catalogue) => {
        if (active) setLoadedParts(catalogue);
      })
      .catch((error: unknown) => {
        console.error(error);
        if (active) setLoadError(true);
      });
    return () => { active = false; };
  }, [parts, loadedParts, value]);

  const allParts = parts ?? loadedParts ?? [];
  const partsLoading = parts == null && loadedParts == null;
  const matches = useMemo(() => {
    const query = value.trim();
    if (!query) return [];
    return allParts
      .filter((part) => (!categorySlug || part.categorySlug === categorySlug)
        && cataloguePartMatchesSearch(part, query))
      .sort((a, b) => a.partNumber.localeCompare(b.partNumber));
  }, [allParts, categorySlug, value]);
  const suggestions = matches.slice(0, SUGGESTION_LIMIT);
  const showSuggestions = focused && Boolean(value.trim());

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(value);
  };

  return (
    <div
      ref={rootRef}
      className={`catalogue-searchbox catalogue-searchbox--${variant} ${className}`.trim()}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setFocused(false);
        }
      }}
    >
      <form id={formId} className={`catalogue-searchbox__form ${formClassName}`.trim()} role="search" onSubmit={submit}>
        <SearchIcon className="catalogue-searchbox__icon" />
        <label htmlFor={inputId} className="sr-only">{ariaLabel}</label>
        <input
          ref={inputRef}
          id={inputId}
          name="q"
          type="search"
          autoComplete="off"
          enterKeyHint="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          aria-label={ariaLabel}
          aria-autocomplete="list"
          aria-expanded={showSuggestions}
          aria-controls={`${inputId}-results`}
        />
        {value && (
          <button
            type="button"
            className="catalogue-searchbox__clear"
            aria-label="Clear search"
            onClick={() => onChange("")}
          >
            <span aria-hidden="true">&times;</span>
          </button>
        )}
        {variant === "mobile" ? (
          <>
            <button type="submit" className="ns-mobile-search__submit" aria-label="Search products">
              <ArrowRight />
            </button>
            <button type="button" className="ns-mobile-search__close" aria-label="Close search" onClick={onClose}>
              <CloseIcon />
            </button>
          </>
        ) : (
          <button type="submit" className="catalogue-searchbox__submit">
            Search
          </button>
        )}
      </form>

      {showSuggestions && (
        <div className="catalogue-searchbox__results" id={`${inputId}-results`} role="listbox" aria-label="Matching parts">
          {loadError ? (
            <p className="catalogue-searchbox__message">Product suggestions are unavailable. Submit your search to try the full catalogue.</p>
          ) : partsLoading ? (
            <p className="catalogue-searchbox__message">Loading matching parts…</p>
          ) : matches.length ? (
            <>
              {suggestions.map((part) => (
                <Link
                  key={part.id}
                  to={`/products/${part.slug}`}
                  className="catalogue-searchbox__result"
                  role="option"
                  aria-selected="false"
                  onClick={() => {
                    setFocused(false);
                    onClose?.();
                  }}
                >
                  <span className="catalogue-searchbox__result-copy">
                    <strong>{part.name}</strong>
                    <small>{part.manufacturer} · {catalogueCategoryBySlug(part.categorySlug)?.name ?? "Parts"}</small>
                  </span>
                  <span className="catalogue-searchbox__part-number">{part.partNumber}</span>
                </Link>
              ))}
              {matches.length > SUGGESTION_LIMIT && (
                <button
                  type="button"
                  className="catalogue-searchbox__all"
                  onClick={() => {
                    setFocused(false);
                    onSubmit(value);
                    onClose?.();
                  }}
                >
                  View all {matches.length.toLocaleString()} matching parts <ArrowRight />
                </button>
              )}
            </>
          ) : (
            <p className="catalogue-searchbox__message">No matching parts found. Try another part number, name or manufacturer.</p>
          )}
        </div>
      )}
    </div>
  );
}
