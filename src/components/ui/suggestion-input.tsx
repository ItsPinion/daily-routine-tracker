"use client";

import { useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface SuggestionInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> {
  value: string;
  onValueChange: (value: string) => void;
  suggestions: string[];
  suggestionLabel: string;
}

export function SuggestionInput({
  value,
  onValueChange,
  suggestions,
  suggestionLabel,
  className,
  id,
  ...props
}: SuggestionInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const listId = `${inputId}-suggestions`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  function selectedIndex() {
    return suggestions.findIndex(
      (suggestion) => value.trim().toLowerCase() === suggestion.toLowerCase(),
    );
  }

  function openSuggestions() {
    setOpen(true);
    setActiveIndex((current) => {
      if (current >= 0 && current < suggestions.length) return current;
      const selected = selectedIndex();
      return selected >= 0 ? selected : suggestions.length ? 0 : -1;
    });
  }

  function closeSuggestions() {
    setOpen(false);
    setActiveIndex(-1);
  }

  function choose(suggestion: string) {
    onValueChange(suggestion);
    closeSuggestions();
    window.requestAnimationFrame(() => inputRef.current?.focus());
  }

  function moveActive(direction: 1 | -1) {
    if (!suggestions.length) return;
    setActiveIndex((current) => {
      if (current < 0) return direction === 1 ? 0 : suggestions.length - 1;
      return (current + direction + suggestions.length) % suggestions.length;
    });
  }

  return (
    <div
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          closeSuggestions();
        }
      }}
    >
      <Input
        ref={inputRef}
        id={inputId}
        value={value}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
        className={cn("pr-11", className)}
        onFocus={openSuggestions}
        onChange={(event) => {
          onValueChange(event.target.value);
          setActiveIndex(-1);
          setOpen(true);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && open) {
            event.preventDefault();
            closeSuggestions();
          } else if (event.key === "ArrowDown") {
            event.preventDefault();
            if (!open) openSuggestions();
            else moveActive(1);
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            if (!open) openSuggestions();
            else moveActive(-1);
          } else if (event.key === "Home" && open) {
            event.preventDefault();
            setActiveIndex(suggestions.length ? 0 : -1);
          } else if (event.key === "End" && open) {
            event.preventDefault();
            setActiveIndex(suggestions.length - 1);
          } else if (event.key === "Enter" && open && activeIndex >= 0) {
            event.preventDefault();
            choose(suggestions[activeIndex]);
          }
        }}
        {...props}
      />
      <button
        type="button"
        aria-label={`${open ? "Hide" : "Show"} ${suggestionLabel} suggestions`}
        aria-expanded={open}
        aria-controls={listId}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          if (open) closeSuggestions();
          else openSuggestions();
          inputRef.current?.focus();
        }}
        className="absolute right-0.5 top-0.5 grid size-9 place-items-center rounded-[0.625rem] text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ChevronDown aria-hidden="true" className={cn("size-4 transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div className="absolute inset-x-0 top-[calc(100%+0.375rem)] z-[70] max-h-56 overflow-y-auto rounded-xl border border-border bg-card p-1.5 shadow-xl">
          <p className="px-2.5 py-1.5 text-[0.625rem] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            Suggestions · custom values are allowed
          </p>
          <div id={listId} role="listbox" aria-label={`${suggestionLabel} suggestions`}>
            {suggestions.map((suggestion, index) => {
              const selected = value.trim().toLowerCase() === suggestion.toLowerCase();
              const active = activeIndex === index;
              return (
                <button
                  id={`${listId}-${index}`}
                  key={suggestion}
                  type="button"
                  role="option"
                  tabIndex={active ? 0 : -1}
                  aria-selected={selected}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      event.preventDefault();
                      closeSuggestions();
                      inputRef.current?.focus();
                    } else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
                      event.preventDefault();
                      const nextIndex = event.key === "Home"
                        ? 0
                        : event.key === "End"
                          ? suggestions.length - 1
                          : (index + (event.key === "ArrowDown" ? 1 : -1) + suggestions.length) % suggestions.length;
                      setActiveIndex(nextIndex);
                      window.requestAnimationFrame(() => {
                        document.getElementById(`${listId}-${nextIndex}`)?.focus();
                      });
                    }
                  }}
                  onClick={() => choose(suggestion)}
                  className={cn(
                    "flex min-h-10 w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm outline-none",
                    active && "bg-muted",
                    selected && "bg-primary/10 text-primary",
                  )}
                >
                  <span>{suggestion}</span>
                  {selected && <Check aria-hidden="true" className="size-3.5" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
