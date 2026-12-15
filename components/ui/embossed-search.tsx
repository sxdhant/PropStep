"use client";
import { useId, useLayoutEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
const styles = `
.emb-search {
  --base: #E5E5DB;
  --ink: #454139;
  --diameter: 70px;
  --radius: calc(var(--diameter) / 2);
  --duration: 380ms;
  --morph: ease-in-out;
  --reveal: cubic-bezier(.23, 1, .32, 1);
  --well: linear-gradient(180deg, color-mix(in srgb, var(--base), #5b5142 12%), color-mix(in srgb, var(--base), #5b5142 5%));
  --inner-rim: inset 0 2px 3px #534b3d55, inset 0 1px 1px #534b3d26, inset 0 -1.5px 1px #ffffffed;
  position: relative;
  width: min(100%, 476px);
  height: var(--diameter);
  margin: 0;
  isolation: isolate;
  overflow: clip;
  container-type: inline-size;
  clip-path: inset(0 calc(50% - var(--radius)) round var(--radius));
  transition: clip-path var(--duration) var(--morph);
  pointer-events: none;
  font: 400 25px/1.2 "Helvetica Neue", Arial, sans-serif;
}
.emb-search[data-open=true] { clip-path: inset(0 0 round var(--radius)); }
.emb-search *, .emb-search *::before { box-sizing: border-box; }
.emb-search__surface, .emb-search__track { position: absolute; inset-block: 0; }
.emb-search__surface { inset-inline: 0; }
.emb-search__track {
  width: calc(50% - var(--radius));
  transition: transform var(--duration) var(--morph);
}
.emb-search__left { left: 0; transform: translateX(100%); }
.emb-search__right { right: 0; transform: translateX(-100%); }
.emb-search[data-open=true] .emb-search__track { transform: translateX(0); }
.emb-search__surface i {
  position: absolute;
  width: var(--radius);
  height: 100%;
  overflow: hidden;
}
.emb-search__left i { left: 0; }
.emb-search__right i { right: 0; }
.emb-search__surface i::before {
  content: "";
  position: absolute;
  width: calc(var(--diameter) * 2);
  height: 100%;
  border-radius: var(--radius);
  background: var(--well);
  box-shadow: var(--inner-rim);
}
.emb-search__right i::before { right: 0; }
.emb-search__middle {
  position: absolute;
  inset: 0 calc(var(--radius) - .5px);
  overflow: hidden;
  transform: scaleX(.002);
  transition: transform var(--duration) var(--morph);
}
.emb-search__middle::before {
  content: "";
  position: absolute;
  inset: 0 -8px;
  background: var(--well);
  box-shadow: var(--inner-rim);
}
.emb-search[data-open=true] .emb-search__middle { transform: scaleX(1); }
.emb-search button {
  appearance: none;
  border: 0;
  padding: 0;
  background: transparent;
  cursor: pointer;
  color: var(--ink);
  display: grid;
  place-items: center;
  border-radius: 50%;
}
.emb-search button:focus-visible { outline: 2px solid #484841; outline-offset: -5px; }
.emb-search__trigger {
  position: absolute; inset: 0 auto auto 0;
  width: var(--diameter); height: var(--diameter);
  pointer-events: auto;
}
.emb-search svg { stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; }
.emb-search__trigger svg {
  width: 31px; height: 31px; stroke-width: 2.25;
  transition: transform 160ms var(--reveal);
}
.emb-search__trigger:active svg { transform: scale(.94); }
.emb-search[data-open=false] .emb-search__trigger:focus-visible { outline: none; }
.emb-search[data-open=false] .emb-search__trigger:focus-visible::after {
  content: "";
  position: absolute;
  bottom: 11px;
  width: 18px;
  height: 2px;
  border-radius: 2px;
  background: currentColor;
}
.emb-search__input, .emb-search__close {
  position: absolute;
  opacity: 0;
  pointer-events: none;
  transition: transform var(--duration) var(--morph), opacity 110ms ease-out;
}
.emb-search__input {
  transform: translateX(calc(50cqw - var(--radius)));
  appearance: none; border: 0; outline: none; background: transparent;
  inset: 0 48px 0 var(--diameter);
  width: calc(100% - var(--diameter) - 48px); min-width: 0;
  margin: 0; padding: 0; font: inherit; letter-spacing: -.02em;
  color: var(--ink); caret-color: currentColor;
}
.emb-search__input::-webkit-search-cancel-button { appearance: none; }
.emb-search__input::placeholder { color: var(--ink); opacity: 1; }
.emb-search__input[placeholder="..."]:placeholder-shown {
  --dot: radial-gradient(circle, var(--ink, #fcfbf6) 2px, transparent 2.6px);
  background-image: var(--dot), var(--dot), var(--dot);
  background-position: 3px center, 12px center, 21px center;
  background-size: 6px 6px;
  background-repeat: no-repeat;
}
.emb-search__input[placeholder="..."]::placeholder { opacity: 0; }
.emb-search button.emb-search__close {
  transform: translateX(calc(var(--radius) - 50cqw));
  right: 5px; top: calc(50% - 22px); width: 44px; height: 44px; color: var(--ink);
}
.emb-search__close svg { width: 15px; height: 15px; stroke-width: 1.6; }
.emb-search[data-open=true] :is(.emb-search__input, .emb-search__close) {
  pointer-events: auto; opacity: 1; transform: translateX(0);
  transition: transform var(--duration) var(--morph), opacity 180ms 95ms ease-out;
}
.emb-search[data-instant=true], .emb-search[data-instant=true] *, .emb-search[data-instant=true] *::before { transition: none; }
@media (prefers-reduced-motion: reduce) {
  .emb-search, .emb-search *, .emb-search *::before { transition: none !important; }
}
`;

export interface EmbossedSearchProps {
  onSearch: (query: string) => void;
  placeholder?: string;
  label?: string;
  onOpenChange?: (open: boolean) => void;
  /** Called on every keystroke, for live results */
  onQueryChange?: (query: string) => void;
}

export function EmbossedSearch({
  onSearch, placeholder = "...", label = "Search", onOpenChange, onQueryChange,
}: EmbossedSearchProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [instant, setInstant] = useState(false);
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    if (open) input.current?.focus({ preventScroll: true });
  }, [open]);

  function close(fromKeyboard: boolean) {
    setInstant(fromKeyboard);
    setOpen(false);
    setQuery("");
    onQueryChange?.("");
    onOpenChange?.(false);
    if (fromKeyboard) trigger.current?.focus({ preventScroll: true });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim()) onSearch(query.trim());
    else input.current?.focus();
  }

  function handleKey(event: KeyboardEvent<HTMLFormElement>) {
    if (open && event.key === "Escape" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    }
  }

  return (
    <form className="emb-search" data-open={open} data-instant={instant}
      role="search" aria-label={label} onSubmit={submit} onKeyDown={handleKey}>
      <style>{styles}</style>
      <div className="emb-search__surface" aria-hidden="true">
        <span className="emb-search__middle" />
        <span className="emb-search__track emb-search__left"><i /></span>
        <span className="emb-search__track emb-search__right"><i /></span>
      </div>
      <span className="emb-search__track emb-search__left">
        <button ref={trigger} className="emb-search__trigger" type="button"
          aria-label={open ? "Submit search" : "Open search"}
          aria-expanded={open} aria-controls={inputId}
          onClick={event => {
            if (open) event.currentTarget.form?.requestSubmit();
            else {
              setInstant(event.detail === 0);
              setOpen(true);
              onOpenChange?.(true);
            }
          }}>
          <svg viewBox="0 0 32 32" aria-hidden="true" fill="none">
            <circle cx="13.6" cy="13.6" r="8.4" />
            <path d="m20 20 6.8 6.8" />
          </svg>
        </button>
      </span>
      <input id={inputId} ref={input} className="emb-search__input"
        type="search" aria-label={label} placeholder={placeholder} autoComplete="off"
        enterKeyHint="search" disabled={!open} value={query}
        onChange={event => { setQuery(event.target.value); onQueryChange?.(event.target.value); }} />
      <button type="button" className="emb-search__close" aria-label="Close search"
        disabled={!open} onClick={event => close(event.detail === 0)}>
        <svg viewBox="0 0 20 20" aria-hidden="true" fill="none"><path d="m5 5 10 10M15 5 5 15" /></svg>
      </button>
    </form>
  );
}
