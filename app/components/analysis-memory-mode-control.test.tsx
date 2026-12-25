import { isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  AnalysisMemoryModeControl,
} from "./AnalysisMemoryModeControl";

interface InputElementProps {
  children?: ReactNode;
  value?: string;
  type?: string;
  checked?: boolean;
  disabled?: boolean;
  onChange?: (event?: { target: { checked: boolean } }) => void;
}

function findInput(node: ReactNode, matcher: (props: InputElementProps) => boolean): InputElementProps | null {
  if (Array.isArray(node)) {
    for (const child of node) {
      const match = findInput(child, matcher);
      if (match) return match;
    }
    return null;
  }

  if (!isValidElement<InputElementProps>(node)) return null;
  if (node.type === "input" && matcher(node.props)) return node.props;
  return findInput(node.props.children, matcher);
}

describe("AnalysisMemoryModeControl", () => {
  it("renders run modes, the memory toggle, and Single analysis with memory as the default", () => {
    const html = renderToStaticMarkup(
      <AnalysisMemoryModeControl
        runMode="single"
        useMemory
        onRunModeChange={() => undefined}
        onUseMemoryChange={() => undefined}
      />
    );

    expect(html).toContain("Single analysis");
    expect(html).toContain("Blind memory comparison");
    expect(html).toContain("Blind 4-model comparison");
    expect(html).toContain("Use contextual memory");
    expect(html).toContain("Saving a single analysis still updates memory for future entries.");
    expect(html).toMatch(/type="radio"[^>]*checked=""[^>]*value="single"/);
    expect(html).toMatch(/type="checkbox"[^>]*checked=""/);
  });

  it("uses native radio semantics and reports run-mode changes", () => {
    const onRunModeChange = vi.fn();
    const tree = AnalysisMemoryModeControl({
      runMode: "single",
      useMemory: true,
      onRunModeChange,
      onUseMemoryChange: () => undefined,
    });
    const blindInput = findInput(tree, (props) => props.value === "blind-models");

    expect(blindInput).not.toBeNull();
    blindInput?.onChange?.();
    expect(onRunModeChange).toHaveBeenCalledWith("blind-models");
  });

  it("disables the memory toggle during blind memory comparison", () => {
    const html = renderToStaticMarkup(
      <AnalysisMemoryModeControl
        runMode="blind-memory"
        useMemory={false}
        onRunModeChange={() => undefined}
        onUseMemoryChange={() => undefined}
      />
    );

    expect(html).toContain("Blind memory comparison always tests both memory on and memory off.");
    expect(html).toMatch(/type="checkbox"[^>]*disabled=""/);
  });

  it("keeps the memory toggle enabled for blind four-model comparison", () => {
    const onUseMemoryChange = vi.fn();
    const tree = AnalysisMemoryModeControl({
      runMode: "blind-models",
      useMemory: true,
      onRunModeChange: () => undefined,
      onUseMemoryChange,
    });
    const checkbox = findInput(tree, (props) => props.type === "checkbox");

    expect(checkbox?.disabled).toBeFalsy();
    checkbox?.onChange?.({ target: { checked: false } });
    expect(onUseMemoryChange).toHaveBeenCalledWith(false);
  });

  it("disables the fieldsets and inputs while a run is pending", () => {
    const html = renderToStaticMarkup(
      <AnalysisMemoryModeControl
        runMode="single"
        useMemory={false}
        onRunModeChange={() => undefined}
        onUseMemoryChange={() => undefined}
        disabled
      />
    );

    expect(html.match(/<fieldset[^>]*disabled=""/g)).toHaveLength(2);
    expect(html.match(/type="radio"/g)).toHaveLength(3);
  });
});
