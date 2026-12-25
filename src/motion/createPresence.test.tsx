import { render } from "@solidjs/testing-library";
import { createSignal } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { settle, settlePromises } from "../test/settle";
import { createPresence, type PresenceOptions } from "./createPresence";

type Card = { id: string; label: string };

const FIRST_CARD: Card = { id: "first", label: "first" };
const SECOND_CARD: Card = { id: "second", label: "second" };
const THIRD_CARD: Card = { id: "third", label: "third" };

describe("createPresence", () => {
  it("사라지는 모션이 끝난 뒤에 새 값을 보여준다", async () => {
    const { container, enter, finishExit, setCard } = renderPresence();

    settle(() => setCard(SECOND_CARD));
    expect(container).toHaveTextContent("first");

    finishExit(true);
    await settlePromises();
    expect(container).toHaveTextContent("second");
    expect(enter).toHaveBeenLastCalledWith(false);
  });

  it("사라지는 동안 값이 여러 번 바뀌면 마지막 값만 보여준다", async () => {
    const { container, exit, finishExit, setCard } = renderPresence();

    settle(() => setCard(SECOND_CARD));
    settle(() => setCard(THIRD_CARD));
    finishExit(true);
    await settlePromises();

    expect(exit).toHaveBeenCalledOnce();
    expect(container).toHaveTextContent("third");
  });

  it("사라지는 도중 원래 값으로 돌아오면 다시 나타나고 교체하지 않는다", async () => {
    const { container, enter, finishExit, setCard } = renderPresence();

    settle(() => setCard(SECOND_CARD));
    settle(() => setCard(FIRST_CARD));
    expect(enter).toHaveBeenLastCalledWith(true);

    finishExit(false);
    await settlePromises();
    expect(container).toHaveTextContent("first");
  });

  it("같은 키의 값은 모션 없이 바로 갱신한다", () => {
    const { container, enter, exit, setCard } = renderPresence();
    enter.mockClear();

    settle(() => setCard({ id: "first", label: "renamed" }));

    expect(container).toHaveTextContent("renamed");
    expect(exit).not.toHaveBeenCalled();
    expect(enter).not.toHaveBeenCalled();
  });

  it("화면에 사라질 것이 없으면 새 값을 바로 보여준다", () => {
    const { container, setCard } = renderPresence({ exit: () => undefined });

    settle(() => setCard(SECOND_CARD));

    expect(container).toHaveTextContent("second");
  });

  it("처음 나타날 때의 모션을 건너뛸 수 있다", () => {
    expect(renderPresence().enter).toHaveBeenCalledExactlyOnceWith(false);
    expect(renderPresence({ skipInitialEnter: true }).enter).not.toHaveBeenCalled();
  });
});

function renderPresence(overrides: Partial<PresenceOptions<Card>> = {}) {
  const [card, setCard] = createSignal<Card>(FIRST_CARD);
  const enter = vi.fn<(isReturning: boolean) => void>();
  let finishExit: (hasFinished: boolean) => void = () => {};
  const exit = vi.fn<() => Promise<boolean>>(
    () =>
      new Promise((resolve) => {
        finishExit = resolve;
      }),
  );

  function PresenceProbe() {
    const shownCard = createPresence(card, {
      enter,
      exit,
      getKey: (value) => value.id,
      ...overrides,
    });

    return <p>{shownCard().label}</p>;
  }

  const { container } = render(() => <PresenceProbe />);

  return {
    container,
    enter,
    exit,
    finishExit: (hasFinished: boolean) => finishExit(hasFinished),
    setCard,
  };
}
