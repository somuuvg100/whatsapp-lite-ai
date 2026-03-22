import EmojiPicker, { Theme } from "emoji-picker-react";

type Props = {
  theme: "light" | "dark";
  onPick: (emoji: string) => void;
};

/** Isolated so the main bundle can lazy-load `emoji-picker-react`. */
export function EmojiPickerPanel({ theme, onPick }: Props) {
  return (
    <EmojiPicker
      theme={theme === "dark" ? Theme.DARK : Theme.LIGHT}
      onEmojiClick={(e) => onPick(e.emoji)}
      width={320}
      height={400}
    />
  );
}
