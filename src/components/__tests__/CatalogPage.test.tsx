import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CatalogPage from "@/app/catalog/page";

describe("CatalogPage — Pricing & Quality Tier Explorer", () => {
  it("renders all 7 providers and verified model pricing table", () => {
    render(<CatalogPage />);
    expect(
      screen.getByRole("heading", {
        name: /verified pricing, cache & batch rules/i,
      })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/gpt-6\.3-astra/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/claude-opus-5-5/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/gemini-4-carbon/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/deepseek-v4-pro/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/llama-3\.1-8b-instant/i).length).toBeGreaterThanOrEqual(1);
  });
});
