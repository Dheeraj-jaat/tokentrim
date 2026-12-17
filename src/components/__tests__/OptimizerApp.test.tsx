import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { OptimizerApp, WORKLOAD_STORAGE_KEY } from "@/components/OptimizerApp";

describe("OptimizerApp UI — Validation, Persistence, and Results", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("gracefully resets corrupt localStorage data without crashing", () => {
    window.localStorage.setItem(WORKLOAD_STORAGE_KEY, "{broken-json");
    render(<OptimizerApp />);
    expect(
      screen.getByText(/could not be parsed and has been reset/i)
    ).toBeInTheDocument();
    expect(screen.getAllByLabelText(/workload name/i)[0]).toBeInTheDocument();
  });

  it("persists workload edits to versioned localStorage across remounts", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<OptimizerApp />);

    const nameInputs = screen.getAllByLabelText(/workload name/i);
    await user.clear(nameInputs[0]);
    await user.type(nameInputs[0], "Production Billing Bot");

    unmount();

    render(<OptimizerApp />);
    const reloadedInputs = screen.getAllByLabelText(/workload name/i);
    expect(reloadedInputs[0]).toHaveValue("Production Billing Bot");
  });

  it("shows accessible field-level errors when workload label is empty", async () => {
    const user = userEvent.setup();
    render(<OptimizerApp />);

    const nameInputs = screen.getAllByLabelText(/workload name/i);
    await user.clear(nameInputs[0]);
    await user.click(screen.getByRole("button", { name: /calculate savings/i }));

    expect(
      screen.getByText(/give this workload line a short label/i)
    ).toBeInTheDocument();
    expect(nameInputs[0]).toHaveAttribute("aria-invalid", "true");
  });

  it("calculates high-savings (> $1,000/mo) preset and renders Meterline CTA + lead capture after results", async () => {
    const user = userEvent.setup();
    render(<OptimizerApp />);

    await user.click(screen.getByRole("button", { name: /calculate savings/i }));

    expect(
      await screen.findByText(/High-Impact Savings \(> \$1,000\/month\)/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /book meterline call & email report/i })
    ).toBeInTheDocument();
  });

  it("switches to Already-Lean preset and shows honest low-savings (< $50/mo) verdict", async () => {
    const user = userEvent.setup();
    render(<OptimizerApp />);

    await user.click(
      screen.getByRole("button", { name: /already-lean classifier/i })
    );
    await user.click(screen.getByRole("button", { name: /calculate savings/i }));

    expect(
      await screen.findByText(/Honest Verdict \(< \$50\/month savings\)/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /tell me when prices drop/i })
    ).toBeInTheDocument();
  });
});
