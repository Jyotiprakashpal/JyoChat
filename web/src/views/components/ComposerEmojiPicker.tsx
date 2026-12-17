import { useEffect, useRef } from "react";
import EmojiPicker from "emoji-picker-react";
import Icon from "./Icon";
import { Button } from "./Primitives";

export default function ComposerEmojiPicker({ id, triggerId, dark, onSelect, onClose }: {
  id: string;
  triggerId: string;
  dark: boolean;
  onSelect: (emoji: string) => void;
  onClose: () => void;
}) {
  const popup = useRef<HTMLElement>(null);

  useEffect(() => {
    popup.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    function closeOnOutsidePress(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node) || popup.current?.contains(target) || document.getElementById(triggerId)?.contains(target)) return;
      onClose();
    }
    document.addEventListener("pointerdown", closeOnOutsidePress);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePress);
  }, [onClose, triggerId]);

  function dismiss() {
    onClose();
    document.getElementById(triggerId)?.focus({ preventScroll: true });
  }

  return (
    <section
      id={id}
      ref={popup}
      tabIndex={-1}
      role="dialog"
      aria-labelledby={`${id}-title`}
      className="absolute bottom-[calc(100%+8px)] left-2 z-20 w-[min(414px,calc(100%-16px))] overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] shadow-[var(--shadow)] focus-visible:outline-2 focus-visible:outline-indigo-500"
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.defaultPrevented) {
          event.preventDefault();
          dismiss();
        }
      }}
    >
      <header className="flex min-h-11 items-center justify-between border-b border-[var(--line)] ps-4 pe-1">
        <h2 id={`${id}-title`} className="text-sm font-semibold">Emoji</h2>
        <Button className="size-11 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500" icon={<Icon name="close" size="sm" />} label="Close emoji picker" onClick={dismiss} />
      </header>
      <div className="[&_.EmojiPickerReact]:[--epr-emoji-padding:7px] [&_.EmojiPickerReact]:[--epr-category-navigation-button-size:44px] [&_.EmojiPickerReact]:[--epr-picker-border-radius:0px] [&_.EmojiPickerReact]:[--epr-bg-color:var(--surface)] [&_.EmojiPickerReact]:[--epr-text-color:var(--ink-soft)] [&_[role=tablist]]:overflow-x-auto [&_[role=tab]]:shrink-0 [&_[data-epr-part=search-input]]:min-h-11 [&_button:focus-visible]:outline-2 [&_button:focus-visible]:-outline-offset-2 [&_button:focus-visible]:outline-indigo-500">
        <EmojiPicker
          width="100%"
          height="clamp(170px, calc(100dvh - 230px), 380px)"
          colorScheme={dark ? "dark" : "light"}
          cssLayer="base"
          emojiStyle="native"
          autoFocusSearch={false}
          previewConfig={{ showPreview: false }}
          onEmojiClick={({ emoji }) => onSelect(emoji)}
        />
      </div>
    </section>
  );
}
