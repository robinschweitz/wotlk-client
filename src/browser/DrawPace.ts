// Development: how often a page draws (?draw=light). The world, the packets and the interface's Lua run
// every frame either way; only drawing is saved, so that more test clients fit on one computer.
// It is never switched off: drawing also finds the frames under the pointer and loads the land around
// the character, so a page draws now and then, and right before a command that needs the picture.
const LIGHT_INTERVAL = 250;

const PICTURE = new Set(["click", "hover", "click-unit", "hover-unit", "screenshot"]);

/** A command that reads the drawn picture or aims at it. */
export const needsPicture = (command: string): boolean => PICTURE.has(command);

export class DrawPace {
  readonly light: boolean;
  #drawn = -Infinity;
  #waiting: (() => void)[] = [];

  constructor(search: string) {
    this.light = new URLSearchParams(search).get("draw") === "light";
  }

  /** Whether the frame at `now` (ms) is drawn. */
  due(now: number): boolean {
    if (this.light && this.#waiting.length === 0 && now - this.#drawn < LIGHT_INTERVAL) return false;
    this.#drawn = now;
    return true;
  }

  /** Resolves once a frame that starts after this call is drawn. */
  fresh(): Promise<void> {
    return new Promise((resolve) => this.#waiting.push(resolve));
  }

  /** A frame was drawn. */
  done(): void {
    const waiting = this.#waiting;
    this.#waiting = [];
    for (const resolve of waiting) resolve();
  }
}
