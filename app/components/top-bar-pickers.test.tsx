import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AnalystPicker } from "@/components/AnalystPicker";
import { ImageProviderPicker } from "@/components/ImageProviderPicker";
import { ModelPicker } from "@/components/ModelPicker";
import { ViewDensityControl } from "@/components/ViewDensityControl";

describe("controlled top bar pickers", () => {
  it("renders the analyst persona supplied by page state", () => {
    const html = renderToStaticMarkup(
      <AnalystPicker value="mel-robbins" onChange={() => undefined} />
    );

    expect(html).toContain("Mel Robbins");
  });

  it("renders the Gemini model supplied by page state", () => {
    const html = renderToStaticMarkup(
      <ModelPicker value="gemini-3.1-pro-preview" onChange={() => undefined} />
    );

    expect(html).toContain("Gemini 3.1 Pro Preview");
  });

  it("renders a Gemini 4 model supplied by page state", () => {
    const html = renderToStaticMarkup(
      <ModelPicker value="gemini-helium" onChange={() => undefined} />
    );

    expect(html).toContain("Gemini Helium");
  });


  it("renders an available saved provider as the selected option", () => {
    const html = renderToStaticMarkup(
      <ImageProviderPicker
        trialCandidate="black-forest-labs"
        value="dual"
        defaultProvider="midjourney"
        dualModeEnabled
        onChange={() => undefined}
      />
    );

    expect(html).toMatch(/<option[^>]*value="dual"[^>]*selected=""[^>]*>Dual mode<\/option>/);
  });

  it("renders the view-density mode supplied by page state", () => {
    const html = renderToStaticMarkup(
      <ViewDensityControl value="test" onChange={() => undefined} />
    );

    expect(html).toMatch(/aria-checked="true"[^>]*aria-label="Test view"/);
  });

  it("omits Test view when its build-time configuration is disabled", () => {
    const html = renderToStaticMarkup(
      <ViewDensityControl value="insight" onChange={() => undefined} testViewEnabled={false} />
    );

    expect(html).toMatch(/aria-label="Quiet view"/);
    expect(html).toMatch(/aria-label="Insight view"/);
    expect(html).not.toMatch(/aria-label="Test view"/);
  });

  it("renders only Quiet and Insight when role capabilities omit Test", () => {
    const html = renderToStaticMarkup(
      <ViewDensityControl
        value="quiet"
        onChange={() => undefined}
        availableModes={["quiet", "insight"]}
      />
    );

    expect(html).toMatch(/aria-label="Quiet view"/);
    expect(html).toMatch(/aria-label="Insight view"/);
    expect(html).not.toMatch(/aria-label="Test view"/);
  });

  it("keeps detail-view controls available before and after first use", () => {
    const html = renderToStaticMarkup(
      <ViewDensityControl value="insight" onChange={() => undefined} />
    );

    expect(html).toMatch(/aria-label="Quiet view"/);
    expect(html).toMatch(/aria-label="Insight view"/);
  });
});
